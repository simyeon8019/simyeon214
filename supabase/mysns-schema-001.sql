-- =====================================================
-- Instagram Clone - Supabase SQL Schema
-- Service Role Key 기반 권한 제어 (RLS 비활성화)
-- =====================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For text search

-- BEGIN SKIP: USERS TABLE (Method 1 사전 보강으로 대체)
-- =====================================================
-- 1. USERS TABLE
-- =====================================================
-- CREATE TABLE IF NOT EXISTS users (
--   id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
--   clerk_id TEXT UNIQUE NOT NULL, -- Clerk user ID
--   username TEXT UNIQUE NOT NULL CHECK (LENGTH(username) BETWEEN 2 AND 20),
--   email TEXT UNIQUE NOT NULL CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$'),
--   full_name TEXT CHECK (LENGTH(full_name) <= 100),
--   bio TEXT CHECK (LENGTH(bio) <= 150),
--   website TEXT CHECK (LENGTH(website) <= 200),
--   profile_image_url TEXT,
--   is_private BOOLEAN DEFAULT false NOT NULL,
--   is_verified BOOLEAN DEFAULT false NOT NULL,
--   created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
--   updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
-- );
--
-- -- Indexes
-- CREATE INDEX IF NOT EXISTS idx_users_clerk_id ON users(clerk_id);
-- CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
-- CREATE INDEX IF NOT EXISTS idx_users_username_trgm ON users USING gin(username gin_trgm_ops);
-- CREATE INDEX IF NOT EXISTS idx_users_created_at ON users(created_at DESC);
-- END SKIP: USERS TABLE

-- =====================================================
-- 2. INTERESTS (관심사 카테고리)
-- =====================================================
CREATE TABLE IF NOT EXISTS interests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL CHECK (LENGTH(name) BETWEEN 1 AND 50),
  slug TEXT UNIQUE NOT NULL CHECK (LENGTH(slug) BETWEEN 1 AND 50),
  icon TEXT CHECK (LENGTH(icon) <= 10), -- emoji or icon name
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Default interests (only insert if not exists)
INSERT INTO interests (name, slug, icon) 
SELECT * FROM (VALUES
  ('여행', 'travel', '✈️'),
  ('음식', 'food', '🍔'),
  ('패션', 'fashion', '👗'),
  ('뷰티', 'beauty', '💄'),
  ('운동', 'fitness', '💪'),
  ('음악', 'music', '🎵'),
  ('영화', 'movie', '🎬'),
  ('게임', 'game', '🎮'),
  ('반려동물', 'pet', '🐶'),
  ('독서', 'book', '📚'),
  ('사진', 'photography', '📷'),
  ('예술', 'art', '🎨'),
  ('기술', 'tech', '💻'),
  ('자동차', 'car', '🚗'),
  ('인테리어', 'interior', '🏠')
) AS v(name, slug, icon)
WHERE NOT EXISTS (SELECT 1 FROM interests WHERE interests.slug = v.slug);

-- =====================================================
-- 3. USER_INTERESTS (사용자-관심사 매핑)
-- =====================================================
CREATE TABLE IF NOT EXISTS user_interests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  interest_id UUID NOT NULL REFERENCES interests(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, interest_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_user_interests_user ON user_interests(user_id);
CREATE INDEX IF NOT EXISTS idx_user_interests_interest ON user_interests(interest_id);

-- =====================================================
-- 4. POSTS (게시물)
-- =====================================================
CREATE TABLE IF NOT EXISTS posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  caption TEXT CHECK (LENGTH(caption) <= 500),
  location TEXT CHECK (LENGTH(location) <= 200),
  visibility TEXT DEFAULT 'public' NOT NULL CHECK (visibility IN ('public', 'followers', 'private')),
  likes_count INTEGER DEFAULT 0 NOT NULL CHECK (likes_count >= 0),
  comments_count INTEGER DEFAULT 0 NOT NULL CHECK (comments_count >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_posts_user ON posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_visibility ON posts(visibility);
CREATE INDEX IF NOT EXISTS idx_posts_user_created ON posts(user_id, created_at DESC);

-- =====================================================
-- 5. POST_IMAGES (게시물 이미지)
-- =====================================================
CREATE TABLE IF NOT EXISTS post_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL CHECK (LENGTH(image_url) > 0),
  thumbnail_url TEXT CHECK (LENGTH(thumbnail_url) > 0),
  display_order INTEGER NOT NULL DEFAULT 0 CHECK (display_order >= 0 AND display_order < 10),
  width INTEGER CHECK (width > 0 AND width <= 10000),
  height INTEGER CHECK (height > 0 AND height <= 10000),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(post_id, display_order)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_post_images_post ON post_images(post_id);
CREATE INDEX IF NOT EXISTS idx_post_images_order ON post_images(post_id, display_order);

-- Constraint: 최대 10개 이미지
CREATE OR REPLACE FUNCTION check_post_images_limit()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM post_images WHERE post_id = NEW.post_id) >= 10 THEN
    RAISE EXCEPTION 'Cannot add more than 10 images per post';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_post_images_limit
  BEFORE INSERT ON post_images
  FOR EACH ROW EXECUTE FUNCTION check_post_images_limit();

-- =====================================================
-- 6. HASHTAGS (해시태그)
-- =====================================================
CREATE TABLE IF NOT EXISTS hashtags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL CHECK (LENGTH(name) BETWEEN 1 AND 100), -- without '#'
  usage_count INTEGER DEFAULT 0 NOT NULL CHECK (usage_count >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_hashtags_name ON hashtags(name);
CREATE INDEX IF NOT EXISTS idx_hashtags_usage ON hashtags(usage_count DESC);
CREATE INDEX IF NOT EXISTS idx_hashtags_name_trgm ON hashtags USING gin(name gin_trgm_ops);

-- =====================================================
-- 7. POST_HASHTAGS (게시물-해시태그 매핑)
-- =====================================================
CREATE TABLE IF NOT EXISTS post_hashtags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  hashtag_id UUID NOT NULL REFERENCES hashtags(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(post_id, hashtag_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_post_hashtags_post ON post_hashtags(post_id);
CREATE INDEX IF NOT EXISTS idx_post_hashtags_hashtag ON post_hashtags(hashtag_id);

-- Constraint: 최대 30개 해시태그
CREATE OR REPLACE FUNCTION check_post_hashtags_limit()
RETURNS TRIGGER AS $$
BEGIN
  IF (SELECT COUNT(*) FROM post_hashtags WHERE post_id = NEW.post_id) >= 30 THEN
    RAISE EXCEPTION 'Cannot add more than 30 hashtags per post';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_post_hashtags_limit
  BEFORE INSERT ON post_hashtags
  FOR EACH ROW EXECUTE FUNCTION check_post_hashtags_limit();

-- =====================================================
-- 8. COMMENTS (댓글/대댓글)
-- =====================================================
CREATE TABLE IF NOT EXISTS comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_comment_id UUID REFERENCES comments(id) ON DELETE CASCADE, -- NULL = 댓글, NOT NULL = 대댓글
  content TEXT NOT NULL CHECK (LENGTH(content) BETWEEN 1 AND 200),
  likes_count INTEGER DEFAULT 0 NOT NULL CHECK (likes_count >= 0),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
CREATE INDEX IF NOT EXISTS idx_comments_user ON comments(user_id);
CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_comment_id);
CREATE INDEX IF NOT EXISTS idx_comments_created ON comments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_post_created ON comments(post_id, created_at DESC);

-- Constraint: 대대댓글 방지 (1단계만 허용)
CREATE OR REPLACE FUNCTION check_comment_depth()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.parent_comment_id IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM comments 
      WHERE id = NEW.parent_comment_id 
      AND parent_comment_id IS NOT NULL
    ) THEN
      RAISE EXCEPTION 'Only one level of replies is allowed';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_comment_depth
  BEFORE INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION check_comment_depth();

-- =====================================================
-- 9. LIKES (좋아요)
-- =====================================================
CREATE TABLE IF NOT EXISTS likes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CHECK (
    (post_id IS NOT NULL AND comment_id IS NULL) OR
    (post_id IS NULL AND comment_id IS NOT NULL)
  ),
  UNIQUE(user_id, post_id, comment_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_likes_user ON likes(user_id);
CREATE INDEX IF NOT EXISTS idx_likes_post ON likes(post_id);
CREATE INDEX IF NOT EXISTS idx_likes_comment ON likes(comment_id);
CREATE INDEX IF NOT EXISTS idx_likes_user_post ON likes(user_id, post_id) WHERE post_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_likes_user_comment ON likes(user_id, comment_id) WHERE comment_id IS NOT NULL;

-- =====================================================
-- 10. FOLLOWS (팔로우 관계)
-- =====================================================
CREATE TABLE IF NOT EXISTS follows (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' NOT NULL CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CHECK (follower_id != following_id),
  UNIQUE(follower_id, following_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_follows_follower ON follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following ON follows(following_id);
CREATE INDEX IF NOT EXISTS idx_follows_status ON follows(status);
CREATE INDEX IF NOT EXISTS idx_follows_follower_status ON follows(follower_id, status);
CREATE INDEX IF NOT EXISTS idx_follows_following_status ON follows(following_id, status);

-- =====================================================
-- 11. BLOCKS (차단)
-- =====================================================
CREATE TABLE IF NOT EXISTS blocks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  blocker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CHECK (blocker_id != blocked_id),
  UNIQUE(blocker_id, blocked_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_blocks_blocker ON blocks(blocker_id);
CREATE INDEX IF NOT EXISTS idx_blocks_blocked ON blocks(blocked_id);

-- =====================================================
-- 12. SAVED_POSTS (저장한 게시물)
-- =====================================================
CREATE TABLE IF NOT EXISTS saved_posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, post_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_saved_posts_user ON saved_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_posts_post ON saved_posts(post_id);
CREATE INDEX IF NOT EXISTS idx_saved_posts_user_created ON saved_posts(user_id, created_at DESC);

-- =====================================================
-- 13. NOTIFICATIONS (알림)
-- =====================================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES users(id) ON DELETE CASCADE, -- 알림을 발생시킨 사용자
  type TEXT NOT NULL CHECK (type IN ('follow', 'like_post', 'like_comment', 'comment', 'reply', 'mention')),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  is_read BOOLEAN DEFAULT false NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read, created_at DESC);

-- =====================================================
-- 14. MESSAGES (DM - Phase 2)
-- =====================================================
CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (LENGTH(content) BETWEEN 1 AND 1000),
  image_url TEXT CHECK (LENGTH(image_url) > 0),
  is_read BOOLEAN DEFAULT false NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  CHECK (sender_id != receiver_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(sender_id, receiver_id, created_at DESC);

-- =====================================================
-- FUNCTIONS & TRIGGERS
-- =====================================================

-- 1. 업데이트 시간 자동 갱신
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_posts_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_comments_updated_at
  BEFORE UPDATE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_follows_updated_at
  BEFORE UPDATE ON follows
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- 2. 좋아요 카운트 자동 업데이트
CREATE OR REPLACE FUNCTION update_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.post_id IS NOT NULL THEN
      UPDATE posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
    ELSIF NEW.comment_id IS NOT NULL THEN
      UPDATE comments SET likes_count = likes_count + 1 WHERE id = NEW.comment_id;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.post_id IS NOT NULL THEN
      UPDATE posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = OLD.post_id;
    ELSIF OLD.comment_id IS NOT NULL THEN
      UPDATE comments SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = OLD.comment_id;
    END IF;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_likes_count_trigger
  AFTER INSERT OR DELETE ON likes
  FOR EACH ROW EXECUTE FUNCTION update_likes_count();

-- 3. 댓글 카운트 자동 업데이트
CREATE OR REPLACE FUNCTION update_comments_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE posts SET comments_count = comments_count + 1 WHERE id = NEW.post_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE posts SET comments_count = GREATEST(comments_count - 1, 0) WHERE id = OLD.post_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_comments_count_trigger
  AFTER INSERT OR DELETE ON comments
  FOR EACH ROW EXECUTE FUNCTION update_comments_count();

-- 4. 해시태그 사용 카운트 자동 업데이트
CREATE OR REPLACE FUNCTION update_hashtag_usage_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE hashtags SET usage_count = usage_count + 1 WHERE id = NEW.hashtag_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE hashtags SET usage_count = GREATEST(usage_count - 1, 0) WHERE id = OLD.hashtag_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_hashtag_usage_count_trigger
  AFTER INSERT OR DELETE ON post_hashtags
  FOR EACH ROW EXECUTE FUNCTION update_hashtag_usage_count();

-- 5. 알림 생성 함수
CREATE OR REPLACE FUNCTION create_notification()
RETURNS TRIGGER AS $$
BEGIN
  -- 좋아요 알림 (게시물)
  IF TG_TABLE_NAME = 'likes' AND NEW.post_id IS NOT NULL THEN
    INSERT INTO notifications (user_id, actor_id, type, post_id)
    SELECT p.user_id, NEW.user_id, 'like_post', NEW.post_id
    FROM posts p
    WHERE p.id = NEW.post_id AND p.user_id != NEW.user_id;
  
  -- 좋아요 알림 (댓글)
  ELSIF TG_TABLE_NAME = 'likes' AND NEW.comment_id IS NOT NULL THEN
    INSERT INTO notifications (user_id, actor_id, type, comment_id, post_id)
    SELECT c.user_id, NEW.user_id, 'like_comment', NEW.comment_id, c.post_id
    FROM comments c
    WHERE c.id = NEW.comment_id AND c.user_id != NEW.user_id;
  
  -- 댓글 알림
  ELSIF TG_TABLE_NAME = 'comments' AND NEW.parent_comment_id IS NULL THEN
    INSERT INTO notifications (user_id, actor_id, type, post_id, comment_id)
    SELECT p.user_id, NEW.user_id, 'comment', NEW.post_id, NEW.id
    FROM posts p
    WHERE p.id = NEW.post_id AND p.user_id != NEW.user_id;
  
  -- 답글 알림
  ELSIF TG_TABLE_NAME = 'comments' AND NEW.parent_comment_id IS NOT NULL THEN
    INSERT INTO notifications (user_id, actor_id, type, comment_id, post_id)
    SELECT c.user_id, NEW.user_id, 'reply', NEW.id, NEW.post_id
    FROM comments c
    WHERE c.id = NEW.parent_comment_id AND c.user_id != NEW.user_id;
  
  -- 팔로우 알림
  ELSIF TG_TABLE_NAME = 'follows' AND NEW.status = 'accepted' THEN
    INSERT INTO notifications (user_id, actor_id, type)
    VALUES (NEW.following_id, NEW.follower_id, 'follow')
    ON CONFLICT DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER create_notification_on_like
  AFTER INSERT ON likes
  FOR EACH ROW EXECUTE FUNCTION create_notification();

CREATE TRIGGER create_notification_on_comment
  AFTER INSERT ON comments
  FOR EACH ROW EXECUTE FUNCTION create_notification();

CREATE TRIGGER create_notification_on_follow
  AFTER INSERT OR UPDATE ON follows
  FOR EACH ROW EXECUTE FUNCTION create_notification();

-- =====================================================
-- USEFUL VIEWS
-- =====================================================

-- 게시물 상세 정보 (이미지, 좋아요, 댓글 수 포함)
CREATE OR REPLACE VIEW post_details AS
SELECT
  p.id,
  p.user_id,
  p.caption,
  p.location,
  p.visibility,
  p.likes_count,
  p.comments_count,
  p.created_at,
  p.updated_at,
  u.username,
  u.profile_image_url,
  u.is_private AS user_is_private,
  u.is_verified AS user_is_verified,
  COALESCE(img_count.count, 0) AS images_count,
  COALESCE(
    (
      SELECT json_agg(
        json_build_object(
          'id', pi.id,
          'url', pi.image_url,
          'thumbnail_url', pi.thumbnail_url,
          'display_order', pi.display_order,
          'width', pi.width,
          'height', pi.height
        ) ORDER BY pi.display_order
      )
      FROM post_images pi
      WHERE pi.post_id = p.id
    ),
    '[]'::json
  ) AS images
FROM posts p
JOIN users u ON p.user_id = u.id
LEFT JOIN (
  SELECT post_id, COUNT(*)::integer AS count
  FROM post_images
  GROUP BY post_id
) img_count ON p.id = img_count.post_id;

-- 댓글 상세 정보 (작성자 정보 포함)
CREATE OR REPLACE VIEW comment_details AS
SELECT
  c.id,
  c.post_id,
  c.user_id,
  c.parent_comment_id,
  c.content,
  c.likes_count,
  c.created_at,
  c.updated_at,
  u.username,
  u.profile_image_url,
  u.is_verified AS user_is_verified,
  CASE WHEN c.parent_comment_id IS NOT NULL THEN true ELSE false END AS is_reply
FROM comments c
JOIN users u ON c.user_id = u.id;

-- =====================================================
-- DATA VALIDATION SUMMARY
-- =====================================================
-- Users:
--   - username: 2-20자
--   - email: 유효한 이메일 형식
--   - bio: 최대 150자
-- Posts:
--   - caption: 최대 500자
--   - visibility: 'public', 'followers', 'private'만 허용
-- Post Images:
--   - 최대 10개 per post (트리거로 강제)
--   - display_order: 0-9
-- Hashtags:
--   - 최대 30개 per post (트리거로 강제)
-- Comments:
--   - content: 1-200자
--   - 1단계 답글만 허용 (트리거로 강제)
-- Likes:
--   - post_id 또는 comment_id 중 하나만 필수
-- Follows:
--   - 본인 팔로우 불가 (CHECK 제약)
-- Blocks:
--   - 본인 차단 불가 (CHECK 제약)

-- =====================================================
-- END OF SCHEMA
-- =====================================================