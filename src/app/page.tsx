"use client"

import React, { useState } from 'react';
import { LanguageProvider, useLanguage } from '@/components/LanguageContext';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AnalyzeTool } from '@/components/AnalyzeTool';
import { CommunityFeed } from '@/components/CommunityFeed';
import { Dashboard } from '@/components/Dashboard';
import { ShieldCheck, MessageSquare, LayoutDashboard, Globe } from 'lucide-react';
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
    <div className="max-w-4xl mx-auto px-4 py-6 pb-24 md:pb-6">
      <header className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/20 rounded-xl">
            <ShieldCheck className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-primary font-headline">FraudShield AI</h1>
        </div>
        
        <div className="flex items-center gap-2 bg-card p-1 rounded-lg border">
          <Globe className="w-4 h-4 ml-2 text-muted-foreground" />
          <Select value={language} onValueChange={(val) => setLanguage(val as Language)}>
            <SelectTrigger className="w-[120px] border-none bg-transparent focus:ring-0">
              <SelectValue placeholder="Language" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="ta">தமிழ்</SelectItem>
              <SelectItem value="hi">हिन्दी</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </header>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-8 h-12 glass-card">
          <TabsTrigger value="analyze" className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            <span className="hidden sm:inline">{t.analyze}</span>
          </TabsTrigger>
          <TabsTrigger value="community" className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4" />
            <span className="hidden sm:inline">{t.community}</span>
          </TabsTrigger>
          <TabsTrigger value="dashboard" className="flex items-center gap-2">
            <LayoutDashboard className="w-4 h-4" />
            <span className="hidden sm:inline">{t.dashboard}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="analyze">
          <AnalyzeTool onReport={handleReport} />
        </TabsContent>

        <TabsContent value="community">
          <CommunityFeed initialData={prefilledPost} clearInitial={() => setPrefilledPost(null)} />
        </TabsContent>

        <TabsContent value="dashboard">
          <Dashboard />
        </TabsContent>
      </Tabs>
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
