CREATE TABLE IF NOT EXISTS projects (
  id           TEXT    PRIMARY KEY,
  title        TEXT    NOT NULL,
  category     TEXT    NOT NULL,
  tools        TEXT    NOT NULL,
  description  TEXT    NOT NULL DEFAULT '',
  live_url     TEXT    NOT NULL DEFAULT '',
  github_url   TEXT    NOT NULL DEFAULT '',
  image        TEXT    NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_visible   INTEGER NOT NULL DEFAULT 1,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Seed with existing projects
INSERT INTO projects (id, title, category, tools, description, live_url, github_url, display_order) VALUES
  ('proj-001', 'Pixis-AI', 'AI Image Generation App', 'React Native, DALL-E OpenAI API, Node.js, Axios', 'AI-powered image generation app using OpenAI DALL-E API.', 'https://pixis-ai-01a6.onrender.com', '', 1),
  ('proj-002', 'Mahaveer Ecomm', 'Full-Stack E-Commerce Platform', 'React, MongoDB, Node.js, Express, Razorpay, Braintree, JWT', 'Full-stack e-commerce platform with payment integration.', 'https://mahaver-medicos.vercel.app', '', 2),
  ('proj-003', 'Crew-Rental', 'ML-Powered Service Marketplace', 'Python, Keras, OpenAI, DALL-E, React, Node.js, TensorFlow', 'ML-powered service marketplace with AI-driven recommendations.', 'https://crewrental.co/', '', 3),
  ('proj-004', 'Snappy Chat', 'Real-time Chat Application', 'React, MongoDB, Node.js, Express, Socket.io, Redux', 'Real-time chat application with Socket.io.', 'https://snappy-7nr7.onrender.com', '', 4),
  ('proj-005', 'Codex-AI', 'AI Chatbot Platform', 'OpenAI, React-Vite, Node.js, MongoDB', 'AI chatbot platform powered by OpenAI.', 'https://codex-ai-six-drab.vercel.app', '', 5),
  ('proj-006', 'Universal Movies', 'Movie Discovery Platform', 'React, Redux, IMDB API, Node.js, Express', 'Movie discovery platform using IMDB API.', 'https://laxmikant007.github.io/Universal-Movies1', '', 6);
