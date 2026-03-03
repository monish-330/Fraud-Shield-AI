"use client"

import React, { useState, useEffect } from 'react';
import { useLanguage } from '@/components/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { dbStore, Stats } from '@/lib/store';
import { Shield, Users, AlertTriangle, PieChart, Activity } from 'lucide-react';

export function Dashboard() {
  const { t } = useLanguage();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    const load = async () => {
      const s = await dbStore.getStats();
      setStats(s);
    };
    load();
  }, []);

  if (!stats) return null;

  const maxRisk = Math.max(...Object.values(stats.riskLevels));
  const maxCat = Math.max(...Object.values(stats.categories));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="glass-card border-primary/20 bg-primary/5">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-primary/20 rounded-xl text-primary">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground uppercase font-bold tracking-tighter">{t.totalAnalyses}</p>
              <p className="text-3xl font-black">{stats.totalAnalyses}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="glass-card border-accent/20 bg-accent/5">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-accent/20 rounded-xl text-accent">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground uppercase font-bold tracking-tighter">{t.totalReports}</p>
              <p className="text-3xl font-black">{stats.totalReports}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="glass-card border-white/5">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              {t.riskDistribution}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(stats.riskLevels).map(([level, count]) => (
              <div key={level} className="space-y-1">
                <div className="flex justify-between text-xs font-bold uppercase">
                  <span>{t[level.toLowerCase() as keyof typeof t] || level}</span>
                  <span className="text-muted-foreground">{count}</span>
                </div>
                <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-1000 ${level === 'High' ? 'bg-red-500' : level === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'}`}
                    style={{ width: `${(count / maxRisk) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="glass-card border-white/5">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <PieChart className="w-5 h-5 text-accent" />
              {t.catDistribution}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(stats.categories).map(([cat, count]) => (
              <div key={cat} className="space-y-1">
                <div className="flex justify-between text-xs font-bold uppercase">
                  <span>{t[cat.toLowerCase() as keyof typeof t] || cat}</span>
                  <span className="text-muted-foreground">{count}</span>
                </div>
                <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-accent/80 rounded-full transition-all duration-1000"
                    style={{ width: `${(count / maxCat) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card bg-emerald-500/5 border-emerald-500/20">
        <CardContent className="p-8 text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center">
            <Shield className="w-8 h-8 text-emerald-500" />
          </div>
          <h2 className="text-xl font-bold">Safe Surfing Habits</h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            FraudShield AI has processed thousands of messages to help you stay safe. Remember: Banks never ask for OTPs via SMS links.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
