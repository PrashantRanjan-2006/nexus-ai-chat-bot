-- Development Seed Data for Nexus AI System Prompts
INSERT INTO public.saved_prompts (id, user_id, title, content, category, is_favorite, is_system)
VALUES
  ('00000000-0000-0000-0000-000000000101', NULL, 'TypeScript Code Review', 'Review the following TypeScript code for type safety, performance bottlenecks, security vulnerabilities, and maintainability. Provide concrete refactored examples.', 'Programming', false, true),
  ('00000000-0000-0000-0000-000000000102', NULL, 'System Architecture Design', 'Design a scalable, fault-tolerant system architecture for the following requirements. Include a Mermaid.js architecture diagram, database schema, and API contract.', 'Programming', false, true),
  ('00000000-0000-0000-0000-000000000103', NULL, 'Concept Deep-Dive (Feynman Technique)', 'Explain the following topic clearly from first principles, then use a concrete real-world analogy, and conclude with 3 self-test questions.', 'Education', false, true),
  ('00000000-0000-0000-0000-000000000104', NULL, 'Executive Summary & Action Items', 'Distill the following meeting notes or document into: 1) Core Takeaways, 2) Key Decisions, 3) Action Items with owners and deadlines.', 'Productivity', false, true),
  ('00000000-0000-0000-0000-000000000105', NULL, 'Technical Interview Mock', 'Act as a senior staff engineer conducting a system design and coding interview. Ask one focused question at a time and evaluate my responses.', 'Interview preparation', false, true),
  ('00000000-0000-0000-0000-000000000106', NULL, 'Go-To-Market Strategy', 'Create a structured go-to-market strategy covering positioning, target ICP, distribution channels, pricing tiers, and 90-day launch milestones.', 'Business', false, true)
ON CONFLICT (id) DO NOTHING;
