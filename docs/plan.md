-- =====================================================
-- Instagram Clone - Supabase SQL Schema
-- =====================================================

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- For text search

-- =====================================================
-- 1. USERS TABLE
-- =====================================================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clerk_id TEXT UNIQUE NOT NULL, -- Clerk user ID
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  bio TEXT CHECK (LENGTH(bio) <= 150),
  website TEXT,
  profile_image_url TEXT,
  is_private BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_users_clerk_id ON users(clerk_id);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_username_trgm ON users USING gin(username gin_trgm_ops); -- For search

-- =====================================================
-- 2. INTERESTS (관심사 카테고리)
-- =====================================================
CREATE TABLE interests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  icon TEXT, -- emoji or icon name
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Default interests
INSERT INTO interests (name, slug, icon) VALUES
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
  ('인테리어', 'interior', '🏠');

-- =====================================================
-- 3. USER_INTERESTS (사용자-관심사 매핑)
-- =====================================================
CREATE TABLE user_interests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  interest_id UUID NOT NULL REFERENCES interests(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, interest_id)
);

-- Indexes
CREATE INDEX idx_user_interests_user ON user_interests(user_id);
CREATE INDEX idx_user_interests_interest ON user_interests(interest_id);

-- =====================================================
-- 4. POSTS (게시물)
-- =====================================================
CREATE TABLE posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  caption TEXT CHECK (LENGTH(caption) <= 500),
  location TEXT,
  visibility TEXT DEFAULT 'public' CHECK (visibility IN ('public', 'followers', 'private')),
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_posts_user ON posts(user_id);
CREATE INDEX idx_posts_created_at ON posts(created_at DESC);
CREATE INDEX idx_posts_visibility ON posts(visibility);

-- =====================================================
-- 5. POST_IMAGES (게시물 이미지)
-- =====================================================
CREATE TABLE post_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  thumbnail_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_post_images_post ON post_images(post_id);
CREATE INDEX idx_post_images_order ON post_images(post_id, display_order);

-- =====================================================
-- 6. HASHTAGS (해시태그)
-- =====================================================
CREATE TABLE hashtags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT UNIQUE NOT NULL, -- without '#'
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_hashtags_name ON hashtags(name);
CREATE INDEX idx_hashtags_usage ON hashtags(usage_count DESC);
CREATE INDEX idx_hashtags_name_trgm ON hashtags USING gin(name gin_trgm_ops);

-- =====================================================
-- 7. POST_HASHTAGS (게시물-해시태그 매핑)
-- =====================================================
CREATE TABLE post_hashtags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  hashtag_id UUID NOT NULL REFERENCES hashtags(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(post_id, hashtag_id)
);

-- Indexes
CREATE INDEX idx_post_hashtags_post ON post_hashtags(post_id);
CREATE INDEX idx_post_hashtags_hashtag ON post_hashtags(hashtag_id);

-- =====================================================
-- 8. COMMENTS (댓글/대댓글)
-- =====================================================
CREATE TABLE comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  parent_comment_id UUID REFERENCES comments(id) ON DELETE CASCADE, -- NULL = 댓글, NOT NULL = 대댓글
  content TEXT NOT NULL CHECK (LENGTH(content) <= 200 AND LENGTH(content) > 0),
  likes_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_comments_post ON comments(post_id);
CREATE INDEX idx_comments_user ON comments(user_id);
CREATE INDEX idx_comments_parent ON comments(parent_comment_id);
CREATE INDEX idx_comments_created ON comments(created_at DESC);

-- =====================================================
-- 9. LIKES (좋아요)
-- =====================================================
CREATE TABLE likes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (
    (post_id IS NOT NULL AND comment_id IS NULL) OR
    (post_id IS NULL AND comment_id IS NOT NULL)
  ),
  UNIQUE(user_id, post_id, comment_id)
);

-- Indexes
CREATE INDEX idx_likes_user ON likes(user_id);
CREATE INDEX idx_likes_post ON likes(post_id);
CREATE INDEX idx_likes_comment ON likes(comment_id);

-- =====================================================
-- 10. FOLLOWS (팔로우 관계)
-- =====================================================
CREATE TABLE follows (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  follower_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (follower_id != following_id),
  UNIQUE(follower_id, following_id)
);

-- Indexes
CREATE INDEX idx_follows_follower ON follows(follower_id);
CREATE INDEX idx_follows_following ON follows(following_id);
CREATE INDEX idx_follows_status ON follows(status);

-- =====================================================
-- 11. BLOCKS (차단)
-- =====================================================
CREATE TABLE blocks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  blocker_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (blocker_id != blocked_id),
  UNIQUE(blocker_id, blocked_id)
);

-- Indexes
CREATE INDEX idx_blocks_blocker ON blocks(blocker_id);
CREATE INDEX idx_blocks_blocked ON blocks(blocked_id);

-- =====================================================
-- 12. SAVED_POSTS (저장한 게시물)
-- =====================================================
CREATE TABLE saved_posts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, post_id)
);

-- Indexes
CREATE INDEX idx_saved_posts_user ON saved_posts(user_id);
CREATE INDEX idx_saved_posts_post ON saved_posts(post_id);

-- =====================================================
-- 13. NOTIFICATIONS (알림)
-- =====================================================
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES users(id) ON DELETE CASCADE, -- 알림을 발생시킨 사용자
  type TEXT NOT NULL CHECK (type IN ('follow', 'like_post', 'like_comment', 'comment', 'reply', 'mention')),
  post_id UUID REFERENCES posts(id) ON DELETE CASCADE,
  comment_id UUID REFERENCES comments(id) ON DELETE CASCADE,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);

-- =====================================================
-- 14. MESSAGES (DM - Phase 2)
-- =====================================================
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (LENGTH(content) > 0),
  image_url TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CHECK (sender_id != receiver_id)
);

-- Indexes
CREATE INDEX idx_messages_sender ON messages(sender_id);
CREATE INDEX idx_messages_receiver ON messages(receiver_id);
CREATE INDEX idx_messages_created ON messages(created_at DESC);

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
    VALUES (NEW.following_id, NEW.follower_id, 'follow');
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
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- USERS: 모든 사용자 조회 가능, 본인만 수정 가능
CREATE POLICY "Users are viewable by everyone"
  ON users FOR SELECT
  USING (true);

CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  USING (auth.uid()::text = clerk_id);

-- POSTS: 공개 게시물은 모두 조회, 비공개는 팔로워만
CREATE POLICY "Public posts are viewable by everyone"
  ON posts FOR SELECT
  USING (
    visibility = 'public'
    OR user_id IN (
      SELECT id FROM users WHERE clerk_id = auth.uid()::text
    )
    OR (
      visibility = 'followers'
      AND EXISTS (
        SELECT 1 FROM follows
        WHERE following_id = posts.user_id
        AND follower_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
        AND status = 'accepted'
      )
    )
  );

CREATE POLICY "Users can insert their own posts"
  ON posts FOR INSERT
  WITH CHECK (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

CREATE POLICY "Users can update their own posts"
  ON posts FOR UPDATE
  USING (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

CREATE POLICY "Users can delete their own posts"
  ON posts FOR DELETE
  USING (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

-- POST_IMAGES: 게시물과 동일한 정책
CREATE POLICY "Post images are viewable with posts"
  ON post_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM posts
      WHERE posts.id = post_images.post_id
    )
  );

-- COMMENTS: 게시물 볼 수 있으면 댓글도 조회 가능
CREATE POLICY "Comments are viewable with posts"
  ON comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM posts
      WHERE posts.id = comments.post_id
    )
  );

CREATE POLICY "Users can insert comments"
  ON comments FOR INSERT
  WITH CHECK (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

CREATE POLICY "Users can delete their own comments"
  ON comments FOR DELETE
  USING (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
    OR post_id IN (
      SELECT id FROM posts
      WHERE user_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
    )
  );

-- LIKES: 누구나 조회, 본인만 추가/삭제
CREATE POLICY "Likes are viewable by everyone"
  ON likes FOR SELECT
  USING (true);

CREATE POLICY "Users can insert their own likes"
  ON likes FOR INSERT
  WITH CHECK (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

CREATE POLICY "Users can delete their own likes"
  ON likes FOR DELETE
  USING (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

-- FOLLOWS: 모두 조회, 본인만 추가/수정/삭제
CREATE POLICY "Follows are viewable by everyone"
  ON follows FOR SELECT
  USING (true);

CREATE POLICY "Users can follow others"
  ON follows FOR INSERT
  WITH CHECK (
    follower_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

CREATE POLICY "Users can update their follows"
  ON follows FOR UPDATE
  USING (
    follower_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
    OR following_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

CREATE POLICY "Users can unfollow"
  ON follows FOR DELETE
  USING (
    follower_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

-- BLOCKS: 본인 것만 조회/추가/삭제
CREATE POLICY "Users can view their blocks"
  ON blocks FOR SELECT
  USING (
    blocker_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

CREATE POLICY "Users can block others"
  ON blocks FOR INSERT
  WITH CHECK (
    blocker_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

CREATE POLICY "Users can unblock"
  ON blocks FOR DELETE
  USING (
    blocker_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

-- NOTIFICATIONS: 본인 것만 조회/수정
CREATE POLICY "Users can view their notifications"
  ON notifications FOR SELECT
  USING (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

CREATE POLICY "Users can update their notifications"
  ON notifications FOR UPDATE
  USING (
    user_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

-- MESSAGES: 본인이 보낸/받은 메시지만 조회
CREATE POLICY "Users can view their messages"
  ON messages FOR SELECT
  USING (
    sender_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
    OR receiver_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

CREATE POLICY "Users can send messages"
  ON messages FOR INSERT
  WITH CHECK (
    sender_id IN (SELECT id FROM users WHERE clerk_id = auth.uid()::text)
  );

-- =====================================================
-- STORAGE BUCKETS
-- =====================================================

-- Supabase Storage 버킷 생성 (Supabase Dashboard에서 수동 생성)
-- Bucket name: 'posts'
-- Public: true
-- File size limit: 10MB
-- Allowed MIME types: image/jpeg, image/png, image/webp

-- Bucket name: 'avatars'
-- Public: true
-- File size limit: 5MB
-- Allowed MIME types: image/jpeg, image/png, image/webp

-- =====================================================
-- USEFUL VIEWS
-- =====================================================

-- 게시물 상세 정보 (이미지, 좋아요, 댓글 수 포함)
CREATE VIEW post_details AS
SELECT
  p.*,
  u.username,
  u.profile_image_url,
  COALESCE(img_count.count, 0) AS images_count,
  ARRAY(
    SELECT json_build_object(
      'id', pi.id,
      'url', pi.image_url,
      'thumbnail_url', pi.thumbnail_url,
      'order', pi.display_order
    )
    FROM post_images pi
    WHERE pi.post_id = p.id
    ORDER BY pi.display_order
  ) AS images
FROM posts p
JOIN users u ON p.user_id = u.id
LEFT JOIN (
  SELECT post_id, COUNT(*) AS count
  FROM post_images
  GROUP BY post_id
) img_count ON p.id = img_count.post_id;

-- =====================================================
-- END OF SCHEMA
-- =====================================================