"use client"

import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/components/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { dbStore, Post } from '@/lib/store';
import { Badge } from '@/components/ui/badge';
import { ThumbsUp, Calendar, Filter, Plus, X, Search, ChevronDown, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function CommunityFeed({ initialData, clearInitial }: { initialData?: any, clearInitial: () => void }) {
  const { t } = useLanguage();
  const { toast } = useToast();
  const [posts, setPosts] = useState<Post[]>([]);
  const [isPosting, setIsPosting] = useState(false);
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState<'Latest' | 'Most Liked'>('Latest');
  
  const [newPost, setNewPost] = useState({
    title: initialData?.title || '',
    description: initialData?.desc || '',
    category: 'Other'
  });

  useEffect(() => {
    if (initialData) {
      setIsPosting(true);
      setNewPost({
        title: initialData.title,
        description: initialData.desc,
        category: 'Other'
      });
    }
  }, [initialData]);

  const loadPosts = async () => {
    const data = await dbStore.getPosts(filter, sort);
    setPosts(data);
  };

  useEffect(() => {
    loadPosts();
  }, [filter, sort]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.title || !newPost.description) return;
    
    await dbStore.addPost({
      ...newPost,
      riskScore: initialData?.score
    });
    
    toast({
      title: "Alert Published",
      description: "Thank you for contributing to community safety."
    });

    setIsPosting(false);
    setNewPost({ title: '', description: '', category: 'Other' });
    clearInitial();
    loadPosts();
  };

  const handleLike = async (id: string) => {
    await dbStore.likePost(id);
    loadPosts();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-card/50 p-4 rounded-xl border border-white/5">
        <div className="flex flex-wrap gap-2">
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-[140px] h-9">
              <Filter className="w-3 h-3 mr-2 opacity-50" />
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Categories</SelectItem>
              <SelectItem value="UPI">UPI</SelectItem>
              <SelectItem value="Banking">Banking</SelectItem>
              <SelectItem value="Job">Job</SelectItem>
              <SelectItem value="Lottery">Lottery</SelectItem>
              <SelectItem value="Other">Other</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={(val: any) => setSort(val)}>
            <SelectTrigger className="w-[140px] h-9">
              <ChevronDown className="w-3 h-3 mr-2 opacity-50" />
              <SelectValue placeholder="Sort" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Latest">{t.latest}</SelectItem>
              <SelectItem value="Most Liked">{t.mostLiked}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button onClick={() => setIsPosting(true)} className="w-full sm:w-auto bg-accent hover:bg-accent/90 text-accent-foreground">
          <Plus className="w-4 h-4 mr-2" />
          {t.postAlert}
        </Button>
      </div>

      {isPosting && (
        <Card className="glass-card animate-in zoom-in-95 duration-200 border-accent/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-lg">{t.postAlert}</CardTitle>
            <Button variant="ghost" size="icon" onClick={() => { setIsPosting(false); clearInitial(); }}>
              <X className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">{t.postTitle}</label>
                <Input 
                  value={newPost.title} 
                  onChange={e => setNewPost({...newPost, title: e.target.value})}
                  className="bg-background/50"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t.postDesc}</label>
                <Textarea 
                  value={newPost.description} 
                  onChange={e => setNewPost({...newPost, description: e.target.value})}
                  className="bg-background/50 min-h-[100px]"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">{t.category}</label>
                <Select value={newPost.category} onValueChange={val => setNewPost({...newPost, category: val})}>
                  <SelectTrigger className="bg-background/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UPI">UPI</SelectItem>
                    <SelectItem value="Banking">Banking</SelectItem>
                    <SelectItem value="Job">Job Scam</SelectItem>
                    <SelectItem value="Lottery">Lottery</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full bg-accent text-accent-foreground">{t.submit}</Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {posts.map((post) => (
          <Card key={post.id} className="glass-card border-white/5 hover:border-white/10 transition-all group overflow-hidden">
            <CardContent className="p-5">
              <div className="flex justify-between items-start mb-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-lg">{post.title}</h3>
                    <Badge variant="outline" className="text-[10px] py-0 border-primary/30 text-primary">
                      {t[post.category.toLowerCase() as keyof typeof t] || post.category}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Calendar className="w-3 h-3" />
                    {new Date(post.timestamp).toLocaleDateString()}
                  </div>
                </div>
                {post.riskScore && (
                  <div className={`px-2 py-1 rounded text-[10px] font-bold border ${post.riskScore > 70 ? 'border-red-500/50 text-red-400 bg-red-500/5' : 'border-amber-500/50 text-amber-400 bg-amber-500/5'}`}>
                    AI SCORE: {post.riskScore}
                  </div>
                )}
              </div>
              
              <p className="text-sm text-muted-foreground mb-4 line-clamp-3 leading-relaxed bg-background/30 p-3 rounded-lg border border-white/5 italic">
                "{post.description}"
              </p>

              <div className="flex justify-between items-center">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-muted-foreground hover:text-accent group"
                  onClick={() => handleLike(post.id)}
                >
                  <ThumbsUp className="w-4 h-4 mr-2 group-active:scale-125 transition-transform" />
                  {post.likes}
                </Button>
                
                <div className="flex items-center gap-1 text-[10px] font-medium text-emerald-500/70">
                  <CheckCircle className="w-3 h-3" />
                  VERIFIED ALERT
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
