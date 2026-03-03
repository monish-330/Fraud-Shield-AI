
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
    await dbStore.incrementAnalyses(ruleResult.riskLevel);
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
            icon: '/shield-icon.png'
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
          description: "Live notifications will be limited.",
        });
        setHasPermissions(true); // Allow local simulation even if browser notify fails
        setIsLiveActive(true);
      }
    } else {
      setHasPermissions(true);
      setIsLiveActive(true);
    }
  };

  const simulateIncomingScam = () => {
    const scams = [
      "URGENT: Your HDFC account will be blocked today. Update KYC immediately at http://bit.ly/hdfc-secure-update",
      "Congratulations! You won a lottery of 50,000 INR. Click here to claim: http://win-now.site/claim",
      "UPI Transaction of 12,000 INR pending. Verify now to avoid suspension: http://upi-verify.xyz"
    ];
    const randomScam = scams[Math.floor(Math.random() * scams.length)];
    setMessage(randomScam);
    toast({
      title: "Simulated Attack Received",
      description: "Intercepting malicious payload...",
    });
    setTimeout(() => handleAnalyze(randomScam), 1000);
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
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{t.liveShield}</p>
              <p className="text-sm font-semibold">{isLiveActive ? t.monitoringActive : t.monitoringDisabled}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {!hasPermissions ? (
              <Button size="sm" onClick={grantPermissions} className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-[10px] uppercase">
                {t.grantPermissions}
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                {isLiveActive && (
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={simulateIncomingScam}
                    className="border-accent/30 text-accent hover:bg-accent/10 text-[10px] uppercase font-bold"
                  >
                    <Zap className="w-3 h-3 mr-1" /> Simulate Attack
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

      <Card className="glass-card shadow-xl border-white/5">
        <CardHeader>
          <CardTitle className="text-xl font-semibold flex items-center gap-2">
            <Radio className={`w-5 h-5 ${isAnalyzing ? 'text-primary animate-ping' : 'text-primary'}`} />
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
                </div>
              </div>
            </div>

            {aiExplanation && (
              <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-primary flex items-center gap-2 uppercase tracking-widest">
                    <Volume2 className={`w-4 h-4 ${isVoiceLoading ? 'animate-pulse' : ''}`} /> AI Audio Analysis
                  </h3>
                  {isVoiceLoading && <span className="text-[10px] text-muted-foreground animate-pulse">{t.voiceAlertLoading}</span>}
                </div>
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

      {/* Real-time Fraud Alert Popup */}
      <AlertDialog open={showFraudPopup} onOpenChange={setShowFraudPopup}>
        <AlertDialogContent className="glass-card border-red-500/50 max-w-md">
          <AlertDialogHeader>
            <div className="mx-auto w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mb-4">
              <ShieldAlert className="w-10 h-10 text-red-500 animate-bounce" />
            </div>
            <AlertDialogTitle className="text-2xl font-black text-red-500 text-center uppercase italic tracking-tighter">
              {t.warningTitle}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-foreground font-medium p-4 bg-red-500/5 rounded-lg border border-red-500/10">
              {t.fraudDetected}
              <br />
              <span className="text-xs text-muted-foreground block mt-2">
                System identification ID: FS-{Math.floor(Math.random()*10000)}
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction className="bg-red-500 hover:bg-red-600 text-white font-bold w-full uppercase">
              OK, I UNDERSTAND
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
