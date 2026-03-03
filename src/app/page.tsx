"use client"

import React, { useState } from 'react';
import { LanguageProvider, useLanguage } from '@/components/LanguageContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnalyzeTool } from '@/components/AnalyzeTool';
import { CommunityFeed } from '@/components/CommunityFeed';
import { Dashboard } from '@/components/Dashboard';
import { ShieldCheck, MessageSquare, LayoutDashboard, Globe, Lock } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Language } from '@/lib/i18n';

function AppContent() {
  const { t, setLanguage, language } = useLanguage();
  const [activeTab, setActiveTab] = useState('analyze');
  const [prefilledPost, setPrefilledPost] = useState<{title: string, desc: string, score: number} | null>(null);

  const handleReport = (data: {title: string, desc: string, score: number}) => {
    setPrefilledPost(data);
    setActiveTab('community');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 pb-24 md:pb-6 relative min-h-screen">
      <header className="flex flex-col md:flex-row justify-between items-center mb-10 gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="absolute -inset-1 bg-primary/40 blur-md rounded-xl animate-pulse" />
            <div className="relative p-3 bg-card border border-primary/30 rounded-xl shadow-[0_0_20px_rgba(0,186,255,0.2)]">
              <ShieldCheck className="w-8 h-8 text-primary" />
            </div>
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-primary via-cyan-400 to-accent uppercase italic">
              FraudShield AI
            </h1>
            <p className="text-[10px] font-mono text-muted-foreground tracking-[0.2em] flex items-center gap-1">
              <Lock className="w-3 h-3" /> SECURE PROTOCOL v2.4.0
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 bg-card/80 backdrop-blur-sm p-1.5 rounded-xl border border-white/5 shadow-lg">
          <Globe className="w-4 h-4 ml-2 text-primary" />
          <Select value={language} onValueChange={(val) => setLanguage(val as Language)}>
            <SelectTrigger className="w-[110px] border-none bg-transparent focus:ring-0 text-sm font-semibold">
              <SelectValue placeholder="Language" />
            </SelectTrigger>
            <SelectContent className="glass-card">
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="ta">தமிழ்</SelectItem>
              <SelectItem value="hi">हिन्दी</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-10 h-14 glass-card p-1">
          <TabsTrigger value="analyze" className="flex items-center gap-2 data-[state=active]:bg-primary/20 data-[state=active]:text-primary rounded-lg transition-all">
            <ShieldCheck className="w-4 h-4" />
            <span className="hidden sm:inline font-bold uppercase tracking-wider text-xs">{t.analyze}</span>
          </TabsTrigger>
          <TabsTrigger value="community" className="flex items-center gap-2 data-[state=active]:bg-accent/20 data-[state=active]:text-accent rounded-lg transition-all">
            <MessageSquare className="w-4 h-4" />
            <span className="hidden sm:inline font-bold uppercase tracking-wider text-xs">{t.community}</span>
          </TabsTrigger>
          <TabsTrigger value="dashboard" className="flex items-center gap-2 data-[state=active]:bg-secondary/20 data-[state=active]:text-secondary rounded-lg transition-all">
            <LayoutDashboard className="w-4 h-4" />
            <span className="hidden sm:inline font-bold uppercase tracking-wider text-xs">{t.dashboard}</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-6 relative">
          <TabsContent value="analyze" className="focus-visible:ring-0">
            <AnalyzeTool onReport={handleReport} />
          </TabsContent>

          <TabsContent value="community" className="focus-visible:ring-0">
            <CommunityFeed initialData={prefilledPost} clearInitial={() => setPrefilledPost(null)} />
          </TabsContent>

          <TabsContent value="dashboard" className="focus-visible:ring-0">
            <Dashboard />
          </TabsContent>
        </div>
      </Tabs>
      
      <footer className="mt-20 py-10 border-t border-white/5 text-center">
        <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
          SYSTEM STATUS: <span className="text-accent animate-pulse">OPTIMIZED</span> | ENCRYPTION: <span className="text-primary">AES-256</span>
        </p>
      </footer>
    </div>
  );
}

export default function Home() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
