const mysql = require('mysql2');
const questions = require('./question-bank.json');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '123456',
    database: 'smart_tutor',
    port: 3306
});

let count = 0;
questions.forEach((q, index) => {
    pool.query(
        'INSERT INTO questions (text, options, correct_answer, knowledge_point, difficulty, chapter_id, type) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [q.text, JSON.stringify(q.options), q.correctAnswer, q.knowledgePoint, q.difficulty, q.chapterId, q.type],
        (error) => {
            if (error) {
                console.error('插入失败:', error);
                return;
            }
            count++;
            if (count === questions.length) {
                console.log(`成功插入 ${count} 条题目数据`);
                process.exit(0);
            }
        }
    );
});