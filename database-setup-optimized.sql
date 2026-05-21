-- 数据库初始化脚本
-- 删除已存在的数据库（避免重复创建错误）
DROP DATABASE IF EXISTS smart_tutor;
CREATE DATABASE IF NOT EXISTS smart_tutor CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE smart_tutor;

-- 设置字符集
SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;

-- 题目表（包含索引定义）
CREATE TABLE IF NOT EXISTS questions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    text TEXT NOT NULL,
    options TEXT NOT NULL,
    correct_answer INT NOT NULL,
    knowledge_point VARCHAR(255) NOT NULL,
    difficulty ENUM('easy', 'medium', 'hard') NOT NULL,
    chapter_id INT NOT NULL,
    type ENUM('multiple_choice', 'true_false', 'short_answer') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_chapter_id (chapter_id),
    INDEX idx_knowledge_point (knowledge_point)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 知识点评分表
CREATE TABLE IF NOT EXISTS knowledge_scores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL,
    knowledge_point VARCHAR(255) NOT NULL,
    score INT NOT NULL DEFAULT 0,
    last_update_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_user_knowledge (user_id, knowledge_point)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 初始化用户数据
INSERT INTO users (id, name, email) VALUES
('user1', '张绍钧', 'zhangshaojun@example.com');

-- 初始化知识点评分（细粒度知识点）
INSERT INTO knowledge_scores (user_id, knowledge_point, score) VALUES
('user1', '信息与信号', 85),
('user1', '通信系统模型', 75),
('user1', '通信方式分类', 70),
('user1', '信息论基础', 65),
('user1', '信号的分类与描述', 80),
('user1', '周期信号的傅里叶级数', 72),
('user1', '非周期信号的傅里叶变换', 68),
('user1', '信号的频谱分析', 60),
('user1', '随机过程的基本概念', 78),
('user1', '平稳随机过程', 74),
('user1', '高斯随机过程', 66),
('user1', '随机过程的功率谱密度', 58),
('user1', '幅度调制（AM）', 82),
('user1', '频率调制（FM）', 76),
('user1', '解调原理', 64),
('user1', '噪声对模拟通信的影响', 55);

-- 第1章 绪论
INSERT INTO questions (text, options, correct_answer, knowledge_point, difficulty, chapter_id, type) VALUES
('通信系统中，信源编码的主要目的是（    ）', '["提高抗干扰能力", "提高频带利用率", "降低误码率", "实现加密"]', 1, '信息与信号', 'easy', 1, 'multiple_choice'),
('某二进制数字系统在1秒内传输2000个码元，其码元速率为（    ）', '["1000 Baud", "2000 Baud", "2000 bit/s", "4000 bit/s"]', 1, '信息与信号', 'easy', 1, 'multiple_choice'),
('若八进制系统的码元速率为1200 Baud，则信息速率为（    ）', '["1200 bit/s", "2400 bit/s", "3600 bit/s", "4800 bit/s"]', 2, '信息与信号', 'medium', 1, 'multiple_choice'),
('四进制独立等概信源的平均信息量为（    ）', '["1 bit/符号", "2 bit/符号", "3 bit/符号", "4 bit/符号"]', 1, '信息论基础', 'medium', 1, 'multiple_choice'),
('下列通信方式中，属于全双工的是（    ）', '["广播", "对讲机（按键通话）", "电视", "电话"]', 3, '通信方式分类', 'easy', 1, 'multiple_choice'),
('误码率与误信率的关系是（    ）', '["两者始终相等", "误信率一定大于误码率", "二进制时两者相等", "M进制时两者相等"]', 2, '通信系统模型', 'medium', 1, 'multiple_choice'),
('衡量数字通信系统可靠性的主要指标是（    ）', '["频带利用率", "信息速率", "误码率", "带宽"]', 2, '通信系统模型', 'easy', 1, 'multiple_choice'),
('某系统1分钟内传输36000个码元，误码72个，误码率为（    ）', '["2×10^-4", "2×10^-3", "1×10^-4", "1×10^-3"]', 1, '信息论基础', 'medium', 1, 'multiple_choice'),
('下列信号中，属于基带信号的是（    ）', '["调频广播信号", "计算机输出的二进制脉冲", "电视中频信号", "手机发射信号"]', 1, '信息与信号', 'easy', 1, 'multiple_choice'),
('信道容量是指（    ）', '["信道允许传输的最大码元速率", "信道允许传输的最大信息速率", "信道的带宽", "信道的信噪比"]', 1, '信息论基础', 'easy', 1, 'multiple_choice');

-- 第2章 确定信号分析
INSERT INTO questions (text, options, correct_answer, knowledge_point, difficulty, chapter_id, type) VALUES
('信号x(t)的希尔伯特变换相当于对其频谱进行（    ）相移', '["0°", "90°", "45°", "-90°"]', 1, '信号的频谱分析', 'medium', 2, 'multiple_choice'),
('矩形脉冲的能量与其脉宽的关系是（    ）', '["反比", "正比", "平方正比", "无关"]', 1, '信号的分类与描述', 'easy', 2, 'multiple_choice'),
('解析信号的频谱特点是（    ）', '["只有正频率分量", "只有负频率分量", "正负频率对称", "实偶部"]', 0, '信号的频谱分析', 'medium', 2, 'multiple_choice'),
('能量信号的自相关函数与（    ）是傅里叶变换对', '["功率谱密度", "能量谱密度", "幅度谱", "相位谱"]', 1, '非周期信号的傅里叶变换', 'medium', 2, 'multiple_choice'),
('带通信号s(t)=a(t)cos[2πf_c t+φ(t)]的复包络是（    ）', '["a(t)e^{jφ(t)}", "a(t)e^{-jφ(t)}", "a(t)cosφ(t)", "a(t)sinφ(t)"]', 0, '信号的频谱分析', 'hard', 2, 'multiple_choice'),
('实信号的傅里叶变换满足（    ）', '["共轭对称", "共轭反对称", "实部偶对称、虚部奇对称", "A和C"]', 3, '非周期信号的傅里叶变换', 'medium', 2, 'multiple_choice'),
('希尔伯特变换常用于产生（    ）', '["AM信号", "SSB信号", "FM信号", "PCM信号"]', 1, '信号的频谱分析', 'easy', 2, 'multiple_choice'),
('矩形脉冲的带宽（按第一零点）与脉宽T的关系是（    ）', '["B = T", "B = 1/T", "B = 2/T", "B = T/2"]', 1, '周期信号的傅里叶级数', 'medium', 2, 'multiple_choice'),
('信号的等效矩形带宽定义为（    ）', '["∫ |S(f)| df / |S(0)|", "∫ |S(f)|^2 df / S_max", "∫ |S(f)|^2 df / |S(0)|^2", "√(∫ f^2 |S(f)|^2 df)"]', 0, '周期信号的傅里叶级数', 'hard', 2, 'multiple_choice'),
('若s(t) ↔ S(f)，则s(t)cos(2πf_c t)的傅里叶变换是（    ）', '["S(f) * δ(f-f_c)", "1/2[S(f-f_c)+S(f+f_c)]", "S(f-f_c)", "S(f+f_c)"]', 1, '非周期信号的傅里叶变换', 'medium', 2, 'multiple_choice');

-- 第3章 随机过程
INSERT INTO questions (text, options, correct_answer, knowledge_point, difficulty, chapter_id, type) VALUES
('宽平稳随机过程的自相关函数R(τ)满足（    ）', '["R(0)最小", "R(τ) = R(-τ)", "R(τ)为奇函数", "R(0)=0"]', 1, '平稳随机过程', 'easy', 3, 'multiple_choice'),
('均值为0、功率谱为N0/2的噪声称为（    ）', '["带限白噪声", "窄带高斯噪声", "高斯白噪声", "色噪声"]', 2, '随机过程的基本概念', 'easy', 3, 'multiple_choice'),
('平稳随机过程通过线性系统后，输出过程的均值等于（    ）', '["输入均值", "输入均值乘以H(0)", "输入均值除以H(0)", "0"]', 1, '平稳随机过程', 'medium', 3, 'multiple_choice'),
('窄带高斯噪声的包络服从（    ）分布', '["高斯", "均匀", "瑞利", "莱斯"]', 2, '高斯随机过程', 'medium', 3, 'multiple_choice'),
('若宽平稳过程具有各态历经性，则可用（    ）代替统计平均', '["几何平均", "时间平均", "调和平均", "平方平均"]', 1, '随机过程的基本概念', 'easy', 3, 'multiple_choice'),
('匹配滤波器输出的最大信噪比出现在（    ）', '["输入信号结束时刻", "输入信号起始时刻", "任意时刻", "输出信号峰值时刻"]', 0, '随机过程的功率谱密度', 'medium', 3, 'multiple_choice'),
('白噪声通过理想低通滤波器后，输出自相关函数为（    ）', '["常数", "冲激函数", "sinc函数", "指数衰减"]', 2, '随机过程的功率谱密度', 'medium', 3, 'multiple_choice'),
('窄带高斯噪声的相位服从（    ）分布', '["瑞利", "均匀", "高斯", "莱斯"]', 1, '高斯随机过程', 'medium', 3, 'multiple_choice'),
('高斯随机过程的线性变换仍然是（    ）', '["瑞利分布", "泊松分布", "高斯分布", "指数分布"]', 2, '高斯随机过程', 'easy', 3, 'multiple_choice'),
('匹配滤波器的冲激响应h(t)与输入信号s(t)的关系是（    ）', '["h(t) = s(t)", "h(t) = s(T-t)", "h(t) = s^*(T-t)", "h(t) = -s(t)"]', 2, '随机过程的功率谱密度', 'medium', 3, 'multiple_choice');

-- 第4章 模拟通信系统
INSERT INTO questions (text, options, correct_answer, knowledge_point, difficulty, chapter_id, type) VALUES
('AM调幅中，若调幅指数m_a>1会发生（    ）', '["调制效率提高", "过调幅，包络失真", "带宽减小", "载波功率增大"]', 1, '幅度调制（AM）', 'easy', 4, 'multiple_choice'),
('下列调制中，抗噪声性能最好的是（    ）', '["AM", "DSB", "SSB", "FM（大信噪比）"]', 3, '频率调制（FM）', 'medium', 4, 'multiple_choice'),
('SSB信号通常采用（    ）方式产生', '["相干解调", "包络检波", "鉴频器", "锁相环"]', 0, '解调原理', 'medium', 4, 'multiple_choice'),
('调频指数m_f=5，调制频率f_m=1kHz，则FM信号带宽约为（    ）', '["2 kHz", "5 kHz", "10 kHz", "12 kHz"]', 3, '频率调制（FM）', 'medium', 4, 'multiple_choice'),
('角度调制中，最大频偏Δf与调制指数m_f的关系是（    ）', '["Δf = m_f / f_m", "Δf = m_f · f_m", "Δf = m_f + f_m", "Δf = m_f - f_m"]', 1, '频率调制（FM）', 'medium', 4, 'multiple_choice'),
('常规AM系统调制效率最高为（    ）', '["1/2", "1/3", "1", "2/3"]', 1, '幅度调制（AM）', 'medium', 4, 'multiple_choice'),
('门限效应通常出现在（    ）解调中', '["AM同步检波", "DSB相干解调", "SSB相干解调", "FM鉴频"]', 3, '解调原理', 'medium', 4, 'multiple_choice'),
('预加重和去加重技术用于改善FM系统的（    ）', '["高频噪声性能", "低频噪声性能", "非线性失真", "带宽"]', 0, '噪声对模拟通信的影响', 'easy', 4, 'multiple_choice'),
('FDM系统中，各路基带信号通过（    ）实现复用', '["不同时隙", "不同载频", "不同码型", "不同幅度"]', 1, '噪声对模拟通信的影响', 'easy', 4, 'multiple_choice'),
('相同输入信噪比下，输出信噪比最高的线性调制是（    ）', '["AM", "DSB", "SSB", "三者相同（相干解调时）"]', 1, '幅度调制（AM）', 'medium', 4, 'multiple_choice');

-- 验证数据插入结果
SELECT 'Users count:' AS info, COUNT(*) FROM users
UNION ALL
SELECT 'Knowledge scores count:', COUNT(*) FROM knowledge_scores
UNION ALL
SELECT 'Questions count:', COUNT(*) FROM questions;