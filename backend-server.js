// Node.js后端服务器
const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const app = express();
const port = 3000;

// DeepSeek API 配置
const DEEPSEEK_API_KEY = 'sk-9b41342429224b4faff6961800e79698';
const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';

// 中间件
app.use(cors());
app.use(express.json());

// 数据库连接池
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '123456',
    database: 'smart_tutor',
    port: 3306
});

// 测试数据库连接
const testDBConnection = () => {
    pool.getConnection((error, connection) => {
        if (error) {
            console.error('数据库连接失败:', error);
            return;
        }
        console.log('数据库连接成功');
        connection.release();
    });
};

testDBConnection();

// 获取章节题目
app.get('/api/questions/:chapterId', (req, res) => {
    const { chapterId } = req.params;
    pool.query(
        'SELECT * FROM questions WHERE chapter_id = ?',
        [chapterId],
        (error, results) => {
            if (error) {
                console.error('获取题目失败:', error);
                res.status(500).json({ error: '获取题目失败' });
                return;
            }
            // 将 options 字段从 JSON 字符串解析为数组
            const processedResults = results.map(item => ({
                ...item,
                options: JSON.parse(item.options)
            }));
            res.json(processedResults);
        }
    );
});

// 生成测试题
app.post('/api/quiz/generate', (req, res) => {
    const { userId, chapterId, count = 4 } = req.body;
    
    // 获取用户知识点评分
    pool.query(
        'SELECT knowledge_point, score FROM knowledge_scores WHERE user_id = ?',
        [userId],
        (error, scores) => {
            if (error) {
                console.error('获取知识点评分失败:', error);
                res.status(500).json({ error: '获取知识点评分失败' });
                return;
            }
            
            // 获取章节题目
            pool.query(
                'SELECT * FROM questions WHERE chapter_id = ?',
                [chapterId],
                (error, questions) => {
                    if (error) {
                        console.error('获取题目失败:', error);
                        res.status(500).json({ error: '获取题目失败' });
                        return;
                    }
                    
                    // 计算抽题权重
                    const weightedQuestions = questions.map(q => {
                        const score = scores.find(s => s.knowledge_point === q.knowledge_point)?.score || 0;
                        const weight = (100 - score) / (q.difficulty === 'easy' ? 1 : q.difficulty === 'medium' ? 2 : 3);
                        // 解析 options 字段
                        const parsedQuestion = {
                            ...q,
                            options: JSON.parse(q.options)
                        };
                        return { question: parsedQuestion, weight };
                    });
                    
                    // 按权重抽题
                    const selectedQuestions = rouletteWheelSelection(weightedQuestions, count);
                    
                    res.json(selectedQuestions);
                }
            );
        }
    );
});

// 提交答案
app.post('/api/quiz/submit', (req, res) => {
    const { userId, quizId, answers } = req.body;
    
    // 获取题目信息
    const questions = [];
    let completed = 0;
    
    answers.forEach((answer, index) => {
        pool.query(
            'SELECT * FROM questions WHERE id = ?',
            [answer.questionId],
            (error, results) => {
                if (error) {
                    console.error('获取题目失败:', error);
                    res.status(500).json({ error: '获取题目失败' });
                    return;
                }
                questions[index] = results[0];
                completed++;
                
                if (completed === answers.length) {
                    // 计算得分
                    let correct = 0;
                    const results = [];
                    
                    answers.forEach((answer, index) => {
                        const question = questions[index];
                        const isCorrect = answer.userAnswer === question.correct_answer;
                        if (isCorrect) correct++;
                        
                        results.push({
                            questionId: answer.questionId,
                            userAnswer: answer.userAnswer,
                            correctAnswer: question.correct_answer,
                            isCorrect,
                            knowledgePoint: question.knowledge_point
                        });
                    });
                    
                    // 更新知识点评分
                    let updated = 0;
                    
                    for (const result of results) {
                        pool.query(
                            'SELECT score FROM knowledge_scores WHERE user_id = ? AND knowledge_point = ?',
                            [userId, result.knowledgePoint],
                            (error, existingScores) => {
                                if (error) {
                                    console.error('获取知识点评分失败:', error);
                                    res.status(500).json({ error: '获取知识点评分失败' });
                                    return;
                                }
                                
                                const currentScore = existingScores.length > 0 ? existingScores[0].score : 0;
                                const newScore = result.isCorrect 
                                    ? Math.min(100, currentScore + 10) 
                                    : Math.max(0, currentScore - 15);
                                
                                if (existingScores.length > 0) {
                                    pool.query(
                                        'UPDATE knowledge_scores SET score = ?, last_update_time = CURRENT_TIMESTAMP WHERE user_id = ? AND knowledge_point = ?',
                                        [newScore, userId, result.knowledgePoint],
                                        (error) => {
                                            if (error) {
                                                console.error('更新知识点评分失败:', error);
                                                res.status(500).json({ error: '更新知识点评分失败' });
                                                return;
                                            }
                                            updated++;
                                            
                                            if (updated === results.length) {
                                                const totalScore = Math.round((correct / answers.length) * 100);
                                                
                                                res.json({
                                                    totalScore,
                                                    results,
                                                    correctAnswers: correct,
                                                    totalQuestions: answers.length
                                                });
                                            }
                                        }
                                    );
                                } else {
                                    pool.query(
                                        'INSERT INTO knowledge_scores (user_id, knowledge_point, score) VALUES (?, ?, ?)',
                                        [userId, result.knowledgePoint, newScore],
                                        (error) => {
                                            if (error) {
                                                console.error('插入知识点评分失败:', error);
                                                res.status(500).json({ error: '插入知识点评分失败' });
                                                return;
                                            }
                                            updated++;
                                            
                                            if (updated === results.length) {
                                                const totalScore = Math.round((correct / answers.length) * 100);
                                                
                                                res.json({
                                                    totalScore,
                                                    results,
                                                    correctAnswers: correct,
                                                    totalQuestions: answers.length
                                                });
                                            }
                                        }
                                    );
                                }
                            }
                        );
                    }
                }
            }
        );
    });
});

// 轮盘赌算法
function rouletteWheelSelection(items, count) {
    const totalWeight = items.reduce((sum, item) => sum + item.weight, 0);
    const selected = [];
    
    for (let i = 0; i < count; i++) {
        let random = Math.random() * totalWeight;
        let currentWeight = 0;
        
        for (const item of items) {
            currentWeight += item.weight;
            if (currentWeight >= random) {
                selected.push(item.question);
                items = items.filter(i => i !== item);
                totalWeight -= item.weight;
                break;
            }
        }
    }
    
    return selected;
}

// 获取知识点评分
app.get('/api/scores/:userId', (req, res) => {
    const { userId } = req.params;
    pool.query(
        'SELECT knowledge_point, score FROM knowledge_scores WHERE user_id = ?',
        [userId],
        (error, results) => {
            if (error) {
                console.error('获取知识点评分失败:', error);
                res.status(500).json({ error: '获取知识点评分失败' });
                return;
            }
            res.json(results);
        }
    );
});

// 计算知识点评分随时间衰减
function calculateDecayedScore(originalScore, lastUpdateTime) {
    const now = new Date();
    const lastUpdate = new Date(lastUpdateTime);
    const daysSinceUpdate = Math.floor((now - lastUpdate) / (1000 * 60 * 60 * 24));
    
    // 每天衰减1分，最多衰减到30分
    const decay = daysSinceUpdate * 1;
    const decayedScore = Math.max(30, originalScore - decay);
    
    return Math.round(decayedScore * 10) / 10;
}

// 获取所有知识点（带衰减计算）
app.get('/api/knowledge-points/:userId', (req, res) => {
    const { userId } = req.params;
    
    pool.query(
        'SELECT knowledge_point, score, last_update_time FROM knowledge_scores WHERE user_id = ?',
        [userId],
        (error, results) => {
            if (error) {
                console.error('获取知识点评分失败:', error);
                res.status(500).json({ error: '获取知识点评分失败' });
                return;
            }
            
            // 计算衰减后的分数
            const decayedResults = results.map(item => ({
                ...item,
                score: calculateDecayedScore(item.score, item.last_update_time)
            }));
            
            res.json(decayedResults);
        }
    );
});

// 更新知识点评分（答题后调用）
app.post('/api/knowledge-points/update', (req, res) => {
    const { userId, knowledgePoint, correct, total } = req.body;
    
    if (!userId || !knowledgePoint || correct === undefined || total === undefined) {
        res.status(400).json({ error: '参数不完整' });
        return;
    }
    
    // 计算本次答题得分率
    const scoreRate = correct / total;
    
    pool.query(
        'SELECT score, last_update_time FROM knowledge_scores WHERE user_id = ? AND knowledge_point = ?',
        [userId, knowledgePoint],
        (error, results) => {
            if (error) {
                console.error('查询知识点评分失败:', error);
                res.status(500).json({ error: '查询知识点评分失败' });
                return;
            }
            
            let newScore;
            if (results.length > 0) {
                // 已有记录，计算衰减后的分数，再根据答题情况更新
                const decayedScore = calculateDecayedScore(results[0].score, results[0].last_update_time);
                // 新分数 = 衰减后分数 * 0.7 + 本次得分 * 100 * 0.3
                newScore = decayedScore * 0.7 + scoreRate * 100 * 0.3;
                newScore = Math.min(100, Math.max(30, newScore));
                
                pool.query(
                    'UPDATE knowledge_scores SET score = ?, last_update_time = NOW() WHERE user_id = ? AND knowledge_point = ?',
                    [newScore, userId, knowledgePoint],
                    (updateError) => {
                        if (updateError) {
                            console.error('更新知识点评分失败:', updateError);
                            res.status(500).json({ error: '更新知识点评分失败' });
                            return;
                        }
                        res.json({ success: true, score: Math.round(newScore * 10) / 10 });
                    }
                );
            } else {
                // 无记录，创建新记录
                newScore = scoreRate * 100;
                pool.query(
                    'INSERT INTO knowledge_scores (user_id, knowledge_point, score, last_update_time) VALUES (?, ?, ?, NOW())',
                    [userId, knowledgePoint, newScore],
                    (insertError) => {
                        if (insertError) {
                            console.error('创建知识点评分失败:', insertError);
                            res.status(500).json({ error: '创建知识点评分失败' });
                            return;
                        }
                        res.json({ success: true, score: Math.round(newScore * 10) / 10 });
                    }
                );
            }
        }
    );
});

// 按知识点获取题目
app.post('/api/questions/by-knowledge', (req, res) => {
    const { knowledgePoints, count = 4 } = req.body;
    
    if (!knowledgePoints || knowledgePoints.length === 0) {
        res.status(400).json({ error: '请选择至少一个知识点' });
        return;
    }
    
    // 创建占位符
    const placeholders = knowledgePoints.map(() => '?').join(',');
    
    pool.query(
        `SELECT * FROM questions WHERE knowledge_point IN (${placeholders})`,
        knowledgePoints,
        (error, results) => {
            if (error) {
                console.error('获取题目失败:', error);
                res.status(500).json({ error: '获取题目失败' });
                return;
            }
            // 将 options 字段从 JSON 字符串解析为数组
            const processedResults = results.map(item => ({
                ...item,
                options: JSON.parse(item.options)
            }));
            // 随机打乱并选取指定数量
            const shuffled = [...processedResults].sort(() => 0.5 - Math.random());
            res.json(shuffled.slice(0, knowledgePoints.length * count));
        }
    );
});

// 获取动态提醒（使用AI生成）
app.get('/api/reminders/:userId', async (req, res) => {
    const { userId } = req.params;
    
    try {
        // 获取用户知识点评分
        const [scores] = await pool.promise().query(
            'SELECT knowledge_point, score, last_update_time FROM knowledge_scores WHERE user_id = ?',
            [userId]
        );
        
        if (scores.length === 0) {
            res.json([{
                id: 1,
                title: '学习建议',
                content: '暂无学习数据，请先完成测试获取知识点评分。'
            }]);
            return;
        }
        
        // 构建AI提示词，只关注重点复习内容
        const scoresText = scores.map(s => 
            `知识点「${s.knowledge_point}」：得分${Math.round(s.score)}分`
        ).join('\n');
        
        const messages = [
            {
                role: 'system',
                content: `你是一位专业的学习助手，根据学生的知识点评分数据，生成重点复习提醒。
                
                要求：
                1. 只输出需要重点复习的知识点或章节
                2. 每个提醒都是一个独立的要点
                3. 按照优先级排序（得分低的优先）
                4. 输出格式为JSON数组，包含id、title、content字段
                5. title只能是"重点复习"或"加强练习"
                6. content要简洁明确，指出具体需要复习的知识点
                7. 最多返回4条提醒
                
                示例输出格式：
                [
                    {"id": 1, "title": "重点复习", "content": "「调制技术」知识点得分较低，建议重点复习。"},
                    {"id": 2, "title": "加强练习", "content": "「信道编码」需要加强练习以提升掌握程度。"}
                ]`
            },
            {
                role: 'user',
                content: `学生知识点评分数据：\n${scoresText}`
            }
        ];
        
        // 调用DeepSeek API
        const response = await fetch(DEEPSEEK_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: messages,
                temperature: 0.3,
                max_tokens: 500,
                stream: false
            })
        });
        
        if (!response.ok) {
            throw new Error(`API请求失败: ${response.status}`);
        }
        
        const data = await response.json();
        const aiResponse = data.choices[0].message.content;
        
        // 解析JSON响应
        let reminders;
        try {
            reminders = JSON.parse(aiResponse);
        } catch {
            // 如果解析失败，使用备用方案
            reminders = generateBackupReminders(scores);
        }
        
        res.json(reminders.slice(0, 4));
        
    } catch (error) {
        console.error('生成动态提醒失败:', error);
        // 使用备用方案
        const [scores] = await pool.promise().query(
            'SELECT knowledge_point, score, last_update_time FROM knowledge_scores WHERE user_id = ?',
            [userId]
        );
        res.json(generateBackupReminders(scores));
    }
});

// 备用提醒生成函数
function generateBackupReminders(scores) {
    const reminders = [];
    let reminderId = 1;
    
    // 按得分排序（低分优先）
    const sortedScores = [...scores].sort((a, b) => a.score - b.score);
    
    // 只生成重点复习提醒
    for (const score of sortedScores) {
        if (score.score < 80 && reminders.length < 4) {
            reminders.push({
                id: reminderId++,
                title: score.score < 60 ? '重点复习' : '加强练习',
                content: `「${score.knowledge_point}」知识点得分${Math.round(score.score)}分，建议重点复习。`
            });
        }
    }
    
    if (reminders.length === 0) {
        reminders.push({
            id: 1,
            title: '学习建议',
            content: '您的知识掌握情况良好，继续保持！'
        });
    }
    
    return reminders;
}

// 遗忘曲线衰减
app.post('/api/scores/decay', (req, res) => {
    const decayRate = 0.05; // 每日衰减5%
    pool.query(
        'SELECT user_id, knowledge_point, score, last_update_time FROM knowledge_scores',
        (error, scores) => {
            if (error) {
                console.error('获取知识点评分失败:', error);
                res.status(500).json({ error: '获取知识点评分失败' });
                return;
            }
            
            const now = new Date();
            let updated = 0;
            
            for (const score of scores) {
                const daysSinceUpdate = (now - new Date(score.last_update_time)) / (1000 * 60 * 60 * 24);
                if (daysSinceUpdate > 0) {
                    const newScore = score.score * Math.pow(1 - decayRate, daysSinceUpdate);
                    pool.query(
                        'UPDATE knowledge_scores SET score = ?, last_update_time = ? WHERE user_id = ? AND knowledge_point = ?',
                        [newScore, now, score.user_id, score.knowledge_point],
                        (error) => {
                            if (error) {
                                console.error('评分衰减失败:', error);
                                res.status(500).json({ error: '评分衰减失败' });
                                return;
                            }
                            updated++;
                            
                            if (updated === scores.length) {
                                res.json({ message: '评分衰减完成' });
                            }
                        }
                    );
                } else {
                    updated++;
                    
                    if (updated === scores.length) {
                        res.json({ message: '评分衰减完成' });
                    }
                }
            }
        }
    );
});

// 启动服务器
app.listen(port, () => {
    console.log(`服务器运行在 http://localhost:${port}`);
});