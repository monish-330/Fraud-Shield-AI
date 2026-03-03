"use client"

import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/components/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { analyzeMessage, AnalysisResult } from '@/lib/fraud-detector';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, AlertTriangle, CheckCircle2, Share2, Loader2, ShieldCheck, ShieldAlert, Radio, Volume2, Zap } from 'lucide-react';
import { fraudExplanationGenerator } from '@/ai/flows/fraud-explanation-generator';
import { generateVoiceAlert } from '@/ai/flows/voice-alert-flow';
import { dbStore } from '@/lib/store';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from '@/hooks/use-toast';

export function AnalyzeTool({ onReport }: { onReport: (data: {title: string, desc: string, score: number}) => void }) {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [message, setMessage] = useState('');
  const [langMode, setLangMode] = useState<'auto' | 'en' | 'ta' | 'hi'>('auto');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [aiExplanation, setAiExplanation] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // Live Protection State
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [hasPermissions, setHasPermissions] = useState(false);
  const [showFraudPopup, setShowFraudPopup] = useState(false);
  const [isVoiceLoading, setIsVoiceLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleAnalyze = async (manualText?: string) => {
    const textToAnalyze = manualText || message;
    if (!textToAnalyze.trim()) return;
    
    setIsAnalyzing(true);
    setResult(null);
    setAiExplanation('');

    const ruleResult = analyzeMessage(textToAnalyze, langMode === 'auto' ? 'auto' : langMode as any);
    dbStore.incrementAnalyses(ruleResult.riskLevel);
    setResult(ruleResult);

    // AI Explanation & Voice Alert for High Risk
    try {
      const aiResult = await fraudExplanationGenerator({
        message: textToAnalyze,
        languageUsed: ruleResult.languageUsed,
        riskScore: ruleResult.riskScore,
        riskLevel: ruleResult.riskLevel,
        reasons: ruleResult.reasons,
        detectedCategories: ruleResult.detectedCategories
      });
      setAiExplanation(aiResult.explanation);

      if (ruleResult.riskLevel === 'High') {
        setShowFraudPopup(true);
        triggerVoiceAlert(aiResult.explanation, ruleResult.languageUsed.toLowerCase().substring(0, 2) as any);
        
        // Browser Notification
        if (hasPermissions && 'Notification' in window && Notification.permission === 'granted') {
          new Notification(t.warningTitle, {
            body: t.fraudDetected,
          });
        }
      }
    } catch (err) {
      console.error("AI augmentation failed", err);
    }

    setIsAnalyzing(false);
  };

  const triggerVoiceAlert = async (text: string, lang: 'en' | 'ta' | 'hi') => {
    setIsVoiceLoading(true);
    try {
      const { audioDataUri } = await generateVoiceAlert({ text: text.substring(0, 300), language: lang });
      if (audioRef.current) {
        audioRef.current.src = audioDataUri;
        audioRef.current.play();
      }
    } catch (err) {
      console.error("Voice alert failed", err);
    } finally {
      setIsVoiceLoading(false);
    }
  };

  const grantPermissions = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setHasPermissions(true);
        setIsLiveActive(true);
        toast({
          title: t.permissionsGranted,
          description: t.monitoringActive,
        });
      } else {
        toast({
          variant: "destructive",
          title: "Permission Denied",
          description: "Live notifications will be limited to within the app.",
        });
        setHasPermissions(true); // Allow local simulation
        setIsLiveActive(true);
      }
    } else {
      setHasPermissions(true);
      setIsLiveActive(true);
    }
  };

  const simulateIncomingScam = () => {
    const scams = [
      "URGENT: Your bank account will be suspended today. Verify identity immediately to avoid closure: http://bit.ly/bank-security-now",
      "Congratulations! You've won a cash prize of 25,000 INR. Claim your reward here: http://win-now.site/claim-lucky",
      "UPI Transaction of 8,500 INR pending. Click to approve or reject: http://upi-verify.xyz/auth"
    ];
    const randomScam = scams[Math.floor(Math.random() * scams.length)];
    setMessage(randomScam);
    toast({
      title: "Malicious Message Intercepted",
      description: "Analyzing threat payload...",
    });
    setTimeout(() => handleAnalyze(randomScam), 1500);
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
      {/* Hidden Audio Element */}
      <audio ref={audioRef} className="hidden" />

      {/* Live Shield Status Bar */}
      <Card className={`glass-card border-l-4 transition-all duration-500 ${isLiveActive ? 'border-l-accent' : 'border-l-muted'}`}>
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg ${isLiveActive ? 'bg-accent/20 text-accent animate-pulse' : 'bg-muted text-muted-foreground'}`}>
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">{t.liveShield}</p>
              <p className="text-sm font-semibold">{isLiveActive ? t.monitoringActive : t.monitoringDisabled}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {!hasPermissions ? (
              <Button size="sm" onClick={grantPermissions} className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-[10px] uppercase">
                {t.grantPermissions}
              </Button>
            ) : (
              <div className="flex items-center gap-3">
                {isLiveActive && (
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={simulateIncomingScam}
                    className="border-accent/30 text-accent hover:bg-accent/10 text-[10px] uppercase font-bold h-8"
                  >
                    <Zap className="w-3 h-3 mr-1" /> SIMULATE ATTACK
                  </Button>
                )}
                <Switch 
                  id="live-mode" 
                  checked={isLiveActive} 
                  onCheckedChange={setIsLiveActive}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="glass-card shadow-2xl border-white/5">
        <CardHeader>
          <CardTitle className="text-xl font-bold flex items-center gap-2 uppercase tracking-tighter italic">
            <Radio className={`w-5 h-5 ${isAnalyzing ? 'text-primary animate-ping' : 'text-primary'}`} />
            {t.analyze}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{t.language}</label>
            <Select value={langMode} onValueChange={(val: any) => setLangMode(val)}>
              <SelectTrigger className="w-full bg-background/50 border-white/5 h-11">
                <SelectValue placeholder={t.auto} />
              </SelectTrigger>
              <SelectContent className="glass-card">
                <SelectItem value="auto">{t.auto}</SelectItem>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="ta">தமிழ்</SelectItem>
                <SelectItem value="hi">हिन्दी</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Textarea 
            placeholder={t.pasteMessage} 
            className="min-h-[160px] bg-background/50 border-white/5 focus-visible:ring-primary/50 text-base resize-none placeholder:text-muted-foreground/30 font-mono"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />

          <Button 
            className="w-full h-12 text-lg font-black bg-primary hover:bg-primary/90 transition-all shadow-[0_0_20px_rgba(0,186,255,0.3)] uppercase italic"
            onClick={() => handleAnalyze()}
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
              <div className="flex items-center gap-5">
                <div className={`p-4 rounded-2xl ${getRiskColor(result.riskLevel)} border shadow-lg`}>
                  {getRiskIcon(result.riskLevel)}
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1">{t.riskLevel}</p>
                  <p className={`text-3xl font-black ${result.riskLevel === 'High' ? 'text-red-500' : result.riskLevel === 'Medium' ? 'text-amber-500' : 'text-emerald-500'} uppercase italic`}>
                    {t[result.riskLevel.toLowerCase() as keyof typeof t]}
                  </p>
                </div>
              </div>
              
              <div className="flex flex-col items-center">
                <div className="relative flex items-center justify-center">
                  <svg className="w-24 h-24 transform -rotate-90">
                    <circle cx="48" cy="48" r="42" fill="none" stroke="currentColor" strokeWidth="10" className="text-muted/20" />
                    <circle cx="48" cy="48" r="42" fill="none" stroke="currentColor" strokeWidth="10" 
                      strokeDasharray={2 * Math.PI * 42} 
                      strokeDashoffset={2 * Math.PI * 42 * (1 - result.riskScore / 100)} 
                      className={`${result.riskLevel === 'High' ? 'text-red-500' : result.riskLevel === 'Medium' ? 'text-amber-500' : 'text-emerald-500'} transition-all duration-1000 ease-out`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="absolute text-2xl font-black tracking-tighter">{result.riskScore}</span>
                </div>
                <p className="text-[10px] font-black text-muted-foreground mt-2 uppercase tracking-widest">{t.riskScore}</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <h3 className="font-bold text-xs uppercase tracking-[0.2em] text-muted-foreground border-b border-white/10 pb-2">{t.reasons}</h3>
                <ul className="space-y-3">
                  {result.reasons.map((reason, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-foreground/80 leading-relaxed">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0 shadow-[0_0_8px_rgba(0,186,255,0.6)]" />
                      {reason}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-4">
                <h3 className="font-bold text-xs uppercase tracking-[0.2em] text-muted-foreground border-b border-white/10 pb-2">{t.indicators}</h3>
                <div className="flex flex-wrap gap-2">
                  {result.detectedCategories.map((cat, i) => (
                    <Badge key={i} variant="secondary" className="px-3 py-1 bg-primary/10 text-primary border-primary/20 font-bold uppercase text-[10px]">
                      {t[cat.replace(' ', '').toLowerCase() as keyof typeof t] || cat}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            {aiExplanation && (
              <div className="bg-primary/5 p-5 rounded-2xl border border-primary/10 space-y-4 shadow-inner">
                <div className="flex items-center justify-between">
                  <h3 className="text-[10px] font-black text-primary flex items-center gap-2 uppercase tracking-[0.3em]">
                    <Volume2 className={`w-4 h-4 ${isVoiceLoading ? 'animate-pulse' : ''}`} /> AI SECURITY ANALYSIS
                  </h3>
                  {isVoiceLoading && <span className="text-[9px] text-muted-foreground animate-pulse font-bold">{t.voiceAlertLoading}</span>}
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/90 italic font-medium">{aiExplanation}</p>
              </div>
            )}

            <Button 
              variant="outline" 
              className="w-full h-11 border-primary/30 hover:bg-primary/10 text-primary font-bold uppercase italic text-xs tracking-widest"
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

      {/* Real-time Fraud Alert Popup */}
      <AlertDialog open={showFraudPopup} onOpenChange={setShowFraudPopup}>
        <AlertDialogContent className="glass-card border-red-500/40 max-w-sm">
          <AlertDialogHeader>
            <div className="mx-auto w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(239,68,68,0.3)]">
              <ShieldAlert className="w-12 h-12 text-red-500 animate-bounce" />
            </div>
            <AlertDialogTitle className="text-2xl font-black text-red-500 text-center uppercase italic tracking-tighter leading-none">
              {t.warningTitle}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-foreground font-bold p-5 bg-red-500/10 rounded-xl border border-red-500/20 mt-4">
              {t.fraudDetected}
              <br />
              <span className="text-[9px] text-muted-foreground block mt-3 font-mono opacity-50">
                THREAT ID: FS-{Math.floor(Math.random()*100000)} | PROTOCOL: SIGMA-9
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6">
            <AlertDialogAction className="bg-red-500 hover:bg-red-600 text-white font-black w-full uppercase h-12 rounded-xl">
              CONFIRM & SECURE
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
