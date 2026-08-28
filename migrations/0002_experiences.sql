-- experiences table
CREATE TABLE IF NOT EXISTS experiences (
  id            TEXT    PRIMARY KEY,
  company       TEXT    NOT NULL,
  role          TEXT    NOT NULL,
  period        TEXT    NOT NULL,
  start_date    TEXT    NOT NULL DEFAULT '',
  description   TEXT    NOT NULL DEFAULT '',
  website_url   TEXT    NOT NULL DEFAULT '',
  logo          TEXT    NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_visible    INTEGER NOT NULL DEFAULT 1,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Seed existing experience entries
INSERT INTO experiences (id, company, role, period, start_date, description, website_url, logo, display_order, is_visible) VALUES
  ('exp-001', 'Antier Solutions', 'SDE2 / Software Engineer', 'NOW', '2025-05',
   'Backend development with Node.js, working on blockchain and Web3 projects. Technologies: AWS, EC2, Ethereum, Nginx, Solidity, Node.js, React Native.',
   'https://www.antiersolutions.com', '', 1, 1),

  ('exp-002', 'WiseWayTec', 'Software Engineer', '2024–25', '2024-08',
   'Aug 2024 – May 2025. Full-stack development and engineering contributions across web applications and backend services.',
   'https://wisewaytec.com', '', 2, 1),

  ('exp-003', 'Zscaler', 'Software Engineer', '2024', '2024-02',
   'Feb 2024 – Aug 2024. Software engineering at a leading cloud security company, contributing to scalable cloud-native solutions and infrastructure.',
   'https://www.zscaler.com', '', 3, 1),

  ('exp-004', 'Affworld Technologies', 'DevOps & Fullstack Developer', '2023–24', '2023-08',
   'Aug 2023 – Feb 2024. Developed admin and client panels with 160+ live advertiser links. Node.js backend with 30% load decrease, MongoDB for data management. Deployed on AWS EC2 with 40% faster performance via CI/CD pipeline.',
   'https://affworld.in', '', 4, 1),

  ('exp-005', 'Affworld Technologies', 'Frontend React Intern', '2022–23', '2022-08',
   'Aug 2022 – Sep 2023. Added features like notification, email marketing and frontend responsiveness using Tailwind CSS and Material UI under senior developers.',
   'https://affworld.in', '', 5, 1),

  ('exp-006', 'IMMWIT Pvt. Ltd.', 'Summer Intern', '2022', '2022-06',
   'Jun 2022 – Aug 2022. Simplified login with Google Auth (60% faster), enhanced website speed by 20% through Context API, ensured responsiveness with Bootstrap and Chakra UI.',
   'https://immwit.com', '', 6, 1),

  ('exp-007', 'Stanford University', 'Code in Place — Student Volunteer', '2021', '2021-04',
   'Apr 2021 – Jun 2021. Code in Place 2021 — Taught Python to 12,000+ students worldwide. Developed an Alexa desktop version Python script with voice commands and advanced Python techniques.',
   'https://codeinplace.stanford.edu', '', 7, 1);
