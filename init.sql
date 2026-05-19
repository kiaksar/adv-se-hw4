
SET client_encoding = 'UTF8';

CREATE TABLE IF NOT EXISTS courses (
    id SERIAL PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    professor VARCHAR(200) NOT NULL,
    units INTEGER NOT NULL CHECK (units > 0),
    description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS comments (
    id SERIAL PRIMARY KEY,
    course_id INTEGER NOT NULL REFERENCES courses (id) ON DELETE CASCADE,
    author_name VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_course_id ON comments (course_id);

INSERT INTO courses (title, professor, units, description)
VALUES
(
    'مهندسی نرم افزار پیشرفته',
    'دکتر دی پیر',
    3,
    'اصول SOLID، الگوهای طراحی شی‌گرا، سبک‌های معماری (لایه‌ای، هگزاگونال)، مستندسازی و بازبینی کد. تحلیل کیفیت نرم‌افزار و بدهی فنی.'
),
(
    'آزمون نرم افزار',
    'دکتر حبیبی',
    3,
    'اصول آزمون نرم افزار و پیاده سازی تست برای coverage بالا'
),
(
    'طراحی سیستم های اتکا پذیر',
    'دکتر حبیبی',
    3,
    'طراحی پیاده سازی و بررسی نکات امنیتی مربوط به سیستم های سایبر فیزیکی'
),
(
    'مباحث ویژه در نرم افزار ۱',
    'دکتر حاجی یی',
    3,
    'بررسی و پیاده سازی الگوریتم های تکاملی'
),
(
    'الگوریتم پیشرفته',
    'دکتر عرفانی',
    3,
    'بررسی تخصصی الگوریتم ها و پیاده سازی آنها'
),
(
    'رایانش ابری',
    'دکتر صحافی',
    3,
    'بررسی مفاهیم ابر، مجازی سازی و پیاده سازی مفاهیم'
);

INSERT INTO comments (course_id, author_name, content)
SELECT c.id, 'دانشجوی نمونه', 'سلام، منبع پیشنهادی برای تمرین‌ها کجاست؟'
FROM courses c
WHERE c.title = 'مهندسی نرم افزار پیشرفته'
  AND NOT EXISTS (SELECT 1 FROM comments LIMIT 1);
