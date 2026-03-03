export interface Post {
  id: string;
  title: string;
  description: string;
  category: string;
  timestamp: number;
  likes: number;
  riskScore?: number;
}

export interface Stats {
  totalAnalyses: number;
  totalReports: number;
  riskLevels: Record<string, number>;
  categories: Record<string, number>;
}

// In-memory simulation of a DB
class Store {
  private posts: Post[] = [
    {
      id: '1',
      title: 'Fake Electricity Bill SMS',
      description: 'Got a message saying power will be cut tonight if I don\'t pay immediately through a link.',
      category: 'Other',
      timestamp: Date.now() - 3600000,
      likes: 12,
      riskScore: 85
    },
    {
      id: '2',
      title: 'HDFC KYC Update Scam',
      description: 'Asks to click bit.ly link to update PAN card or account will be blocked.',
      category: 'Banking',
      timestamp: Date.now() - 7200000,
      likes: 24,
      riskScore: 95
    }
  ];

  private stats: Stats = {
    totalAnalyses: 142,
    totalReports: 2,
    riskLevels: { Low: 45, Medium: 32, High: 65 },
    categories: { UPI: 12, Banking: 45, Job: 18, Lottery: 10, Other: 57 }
  };

  async getPosts(category?: string, sort: 'Latest' | 'Most Liked' = 'Latest') {
    let filtered = category && category !== 'All' ? this.posts.filter(p => p.category === category) : [...this.posts];
    
    if (sort === 'Latest') {
      filtered.sort((a, b) => b.timestamp - a.timestamp);
    } else {
      filtered.sort((a, b) => b.likes - a.likes);
    }
    return filtered;
  }

  async addPost(post: Omit<Post, 'id' | 'timestamp' | 'likes'>) {
    const newPost: Post = {
      ...post,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      likes: 0
    };
    this.posts.unshift(newPost);
    this.stats.totalReports++;
    this.stats.categories[post.category] = (this.stats.categories[post.category] || 0) + 1;
    return newPost;
  }

  async likePost(id: string) {
    const post = this.posts.find(p => p.id === id);
    if (post) post.likes++;
    return post;
  }

  async getStats() {
    return this.stats;
  }

  async incrementAnalyses(riskLevel: string) {
    this.stats.totalAnalyses++;
    this.stats.riskLevels[riskLevel] = (this.stats.riskLevels[riskLevel] || 0) + 1;
  }
}

export const dbStore = new Store();
