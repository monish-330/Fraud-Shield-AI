"use client"

import React, { useState } from 'react';
import { useLanguage } from '@/components/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { analyzeMessage, AnalysisResult } from '@/lib/fraud-detector';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, AlertTriangle, CheckCircle2, Share2, Loader2 } from 'lucide-react';
import { fraudExplanationGenerator } from '@/ai/flows/fraud-explanation-generator';
import { dbStore } from '@/lib/store';

export function AnalyzeTool({ onReport }: { onReport: (data: {title: string, desc: string, score: number}) => void }) {
  const { t, language } = useLanguage();
  const [message, setMessage] = useState('');
  const [langMode, setLangMode] = useState<'auto' | 'en' | 'ta' | 'hi'>('auto');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [aiExplanation, setAiExplanation] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAnalyze = async () => {
    if (!message.trim()) return;
    setIsAnalyzing(true);
    setResult(null);
    setAiExplanation('');

    // Rule-based analysis
    const ruleResult = analyzeMessage(message, langMode === 'auto' ? 'auto' : langMode as any);
    
    // Increment global stats
    await dbStore.incrementAnalyses(ruleResult.riskLevel);
    
    setResult(ruleResult);

    // AI Explanation augmentation
    try {
      const aiResult = await fraudExplanationGenerator({
        message,
        languageUsed: ruleResult.languageUsed,
        riskScore: ruleResult.riskScore,
        riskLevel: ruleResult.riskLevel,
        reasons: ruleResult.reasons,
        detectedCategories: ruleResult.detectedCategories
      });
      setAiExplanation(aiResult.explanation);
    } catch (err) {
      console.error("AI explanation failed", err);
    }

    setIsAnalyzing(false);
  };

  const getRiskColor = (level: string) => {
    if (level === 'High') return 'text-red-500 bg-red-500/10 border-red-500/20';
    if (level === 'Medium') return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
    return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
  };

  const getRiskIcon = (level: string) => {
    if (level === 'High') return <AlertCircle className="w-6 h-6 text-red-500" />;
    if (level === 'Medium') return <AlertTriangle className="w-6 h-6 text-amber-500" />;
    return <CheckCircle2 className="w-6 h-6 text-emerald-500" />;
  };

  return (
    <div className="space-y-6">
      <Card className="glass-card shadow-xl border-white/5">
        <CardHeader>
          <CardTitle className="text-xl font-semibold flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-primary" />
            {t.analyze}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-muted-foreground">{t.language}</label>
            <Select value={langMode} onValueChange={(val: any) => setLangMode(val)}>
              <SelectTrigger className="w-full bg-background/50">
                <SelectValue placeholder={t.auto} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto">{t.auto}</SelectItem>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="ta">தமிழ்</SelectItem>
                <SelectItem value="hi">हिन्दी</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Textarea 
            placeholder={t.pasteMessage} 
            className="min-h-[150px] bg-background/50 focus-visible:ring-primary/50 text-base resize-none"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          <Button 
            className="w-full h-12 text-lg font-semibold bg-primary hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
            onClick={handleAnalyze}
            disabled={isAnalyzing || !message.trim()}
          >
            {isAnalyzing ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> {t.check}...</> : t.check}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card className="animate-in fade-in slide-in-from-bottom-4 duration-500 glass-card border-white/5 overflow-hidden">
          <div className={`h-1.5 w-full ${result.riskLevel === 'High' ? 'bg-red-500' : result.riskLevel === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
          <CardContent className="p-6 md:p-8 space-y-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className={`p-4 rounded-2xl ${getRiskColor(result.riskLevel)} border`}>
                  {getRiskIcon(result.riskLevel)}
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{t.riskLevel}</p>
                  <p className={`text-2xl font-bold ${result.riskLevel === 'High' ? 'text-red-500' : result.riskLevel === 'Medium' ? 'text-amber-500' : 'text-emerald-500'}`}>
                    {t[result.riskLevel.toLowerCase() as keyof typeof t]}
                  </p>
                </div>
              </div>
              
              <div className="flex flex-col items-center">
                <div className="relative flex items-center justify-center">
                  <svg className="w-24 h-24 transform -rotate-90">
                    <circle cx="48" cy="48" r="42" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted/30" />
                    <circle cx="48" cy="48" r="42" fill="none" stroke="currentColor" strokeWidth="8" 
                      strokeDasharray={2 * Math.PI * 42} 
                      strokeDashoffset={2 * Math.PI * 42 * (1 - result.riskScore / 100)} 
                      className={result.riskLevel === 'High' ? 'text-red-500' : result.riskLevel === 'Medium' ? 'text-amber-500' : 'text-emerald-500'}
                    />
                  </svg>
                  <span className="absolute text-2xl font-black">{result.riskScore}</span>
                </div>
                <p className="text-xs font-bold text-muted-foreground mt-2 uppercase">{t.riskScore}</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="font-semibold text-lg border-b pb-2 border-white/10">{t.reasons}</h3>
                <ul className="space-y-2">
                  {result.reasons.map((reason, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0" />
                      {reason}
                    </li>
                  ))}
                  {result.reasons.length === 0 && <li className="text-sm text-muted-foreground italic">No obvious red flags detected.</li>}
                </ul>
              </div>

              <div className="space-y-3">
                <h3 className="font-semibold text-lg border-b pb-2 border-white/10">{t.indicators}</h3>
                <div className="flex flex-wrap gap-2">
                  {result.detectedCategories.map((cat, i) => (
                    <Badge key={i} variant="secondary" className="px-3 py-1 bg-accent/20 text-accent border-accent/20">
                      {t[cat.replace(' ', '').toLowerCase() as keyof typeof t] || cat}
                    </Badge>
                  ))}
                  {result.detectedCategories.length === 0 && <Badge variant="outline" className="opacity-50">None</Badge>}
                </div>
              </div>
            </div>

            {aiExplanation && (
              <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 space-y-2">
                <h3 className="text-sm font-bold text-primary flex items-center gap-2">
                  <Globe className="w-4 h-4" /> AI Explanation
                </h3>
                <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/90">{aiExplanation}</p>
              </div>
            )}

            <Button 
              variant="outline" 
              className="w-full border-primary/30 hover:bg-primary/5 text-primary"
              onClick={() => onReport({
                title: `${result.riskLevel} Risk Message Detected`,
                desc: message,
                score: result.riskScore
              })}
            >
              <Share2 className="w-4 h-4 mr-2" />
              {t.reportToCommunity}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
