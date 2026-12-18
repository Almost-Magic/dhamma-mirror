import { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Send, RotateCcw, Phone, HeartHandshake, Lock, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  decisionFlow,
  angerFlow,
  anxietyFlow,
  sadnessFlow,
  moralFlow,
  reactionFlow,
  practiceFlow,
} from '@/content/staticFlows';
import { detectCrisisLanguage, defaultResources } from '@/content/crisisResources';
import { StaticFlow } from '@/types';

interface Message {
  id: string;
  role: 'mirror' | 'user' | 'crisis';
  content: string;
}

const emotionalStates: { id: string; label: string; flow: StaticFlow }[] = [
  { id: 'anger', label: 'Anger / Resentment / Frustration', flow: angerFlow },
  { id: 'sadness', label: 'Sadness / Grief / Loss', flow: sadnessFlow },
  { id: 'anxiety', label: 'Anxiety / Fear / Worry', flow: anxietyFlow },
  { id: 'hurt', label: 'Hurt / Betrayed / Let down', flow: sadnessFlow },
  { id: 'overwhelm', label: "Overwhelmed / Can't cope", flow: anxietyFlow },
  { id: 'guilt', label: 'Guilt / Shame / Regret', flow: moralFlow },
  { id: 'other', label: 'Something else — understand my reaction', flow: reactionFlow },
];

const entryChoices = [
  { id: 'decision', label: "I'm about to make a decision", flow: decisionFlow },
  { id: 'emotional', label: "I'm in a difficult emotional state", flow: null },
  { id: 'moral', label: 'I have a moral dilemma', flow: moralFlow },
  { id: 'reaction', label: 'I want to understand my reaction', flow: reactionFlow },
  { id: 'practice', label: 'Support for my practice', flow: practiceFlow },
];

let msgCounter = 0;
function nextMsgId(): string {
  msgCounter += 1;
  return `msg-${Date.now()}-${msgCounter}`;
}

function inferFlowFromFreeText(text: string): { flow: StaticFlow | null; showEmotional?: boolean } {
  const lower = text.toLowerCase();
  if (/\b(angry|anger|furious|fuming|resent|frustrat|rage|mad|annoyed|email)\b/.test(lower)) {
    return { flow: angerFlow };
  }
  if (/\b(anxious|anxiety|worried|worry|panic|scared|fear|overwhelm|stress)\b/.test(lower)) {
    return { flow: anxietyFlow };
  }
  if (/\b(sad|grief|grieving|loss|heartbroken|lonely|cry|hurt|betray)\b/.test(lower)) {
    return { flow: sadnessFlow };
  }
  if (/\b(moral|ethic|wrong|right thing|lie|honest|guilt|shame|dilemma)\b/.test(lower)) {
    return { flow: moralFlow };
  }
  if (/\b(decid|decision|choice|choose|quit|leave|accept|offer|should i)\b/.test(lower)) {
    return { flow: decisionFlow };
  }
  if (/\b(meditat|sit|sitting|practice|breath|vipassana|hindrance)\b/.test(lower)) {
    return { flow: practiceFlow };
  }
  if (/\b(react|reaction|snapped|yelled|triggered)\b/.test(lower)) {
    return { flow: reactionFlow };
  }
  return { flow: null };
}

export default function Mirror() {
  const [searchParams] = useSearchParams();
  const entryType = searchParams.get('entry') || 'general';

  const [messages, setMessages] = useState<Message[]>([]);
  const [currentFlow, setCurrentFlow] = useState<StaticFlow | null>(null);
  const [currentStepId, setCurrentStepId] = useState<string | null>(null);
  const [userInput, setUserInput] = useState('');
  const [showEntrySelect, setShowEntrySelect] = useState(false);
  const [showEmotionalSelect, setShowEmotionalSelect] = useState(false);
  const [flowCompleted, setFlowCompleted] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const appendMessages = (items: Message[]) => {
    setMessages((prev) => [...prev, ...items]);
  };

  /**
   * Walk forward from a step id, collecting consecutive 'message' steps
   * until we reach an interactive step ('options' or 'input') or a closing 'reflection'.
   */
  const runFromStep = (flow: StaticFlow, startStepId: string) => {
    const collected: Message[] = [];
    let stepId: string | null = startStepId;
    let safety = 0;

    while (stepId && safety < 10) {
      safety += 1;
      const step = flow.steps[stepId];
      if (!step) {
        stepId = null;
        break;
      }

      if (step.content && step.content.trim()) {
        collected.push({
          id: nextMsgId(),
          role: 'mirror',
          content: step.content,
        });
      }

      if (step.type === 'message' && typeof step.next === 'string') {
        if (step.next === 'end' && !flow.steps['end']) {
          stepId = null;
          setFlowCompleted(true);
          break;
        }
        stepId = step.next;
        continue;
      }

      if (step.type === 'reflection') {
        setCurrentFlow(flow);
        setCurrentStepId(step.id);
        setFlowCompleted(true);
        appendMessages(collected);
        return;
      }

      // Interactive step: 'options' or 'input'
      setCurrentFlow(flow);
      setCurrentStepId(step.id);
      setFlowCompleted(false);
      appendMessages(collected);
      return;
    }

    setCurrentFlow(null);
    setCurrentStepId(null);
    setFlowCompleted(true);
    if (collected.length > 0) {
      appendMessages(collected);
    }
  };

  const startFlow = (flow: StaticFlow) => {
    setShowEntrySelect(false);
    setShowEmotionalSelect(false);
    setFlowCompleted(false);
    runFromStep(flow, flow.entryPoint);
  };

  const initializeForEntry = (entry: string) => {
    setMessages([]);
    setCurrentFlow(null);
    setCurrentStepId(null);
    setUserInput('');
    setShowEntrySelect(false);
    setShowEmotionalSelect(false);
    setFlowCompleted(false);

    if (entry === 'decision') {
      runFromStep(decisionFlow, decisionFlow.entryPoint);
    } else if (entry === 'emotional') {
      setShowEmotionalSelect(true);
      setMessages([
        {
          id: nextMsgId(),
          role: 'mirror',
          content: "What's the feeling that's strongest right now?",
        },
      ]);
    } else if (entry === 'moral') {
      runFromStep(moralFlow, moralFlow.entryPoint);
    } else if (entry === 'reaction') {
      runFromStep(reactionFlow, reactionFlow.entryPoint);
    } else if (entry === 'practice') {
      runFromStep(practiceFlow, practiceFlow.entryPoint);
    } else {
      setShowEntrySelect(true);
      setMessages([
        {
          id: nextMsgId(),
          role: 'mirror',
          content:
            "What brings you here today?\n\nTake your time. Choose a path below, or simply write what's on your mind.",
        },
      ]);
    }
  };

  useEffect(() => {
    initializeForEntry(entryType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entryType]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  }, [messages, showEntrySelect, showEmotionalSelect, flowCompleted]);

  const handleEntryChoice = (choice: (typeof entryChoices)[number]) => {
    appendMessages([{ id: nextMsgId(), role: 'user', content: choice.label }]);
    setShowEntrySelect(false);

    if (choice.flow) {
      startFlow(choice.flow);
    } else {
      setShowEmotionalSelect(true);
      appendMessages([
        {
          id: nextMsgId(),
          role: 'mirror',
          content: "What's the feeling that's strongest right now?",
        },
      ]);
    }
  };

  const handleEmotionalSelect = (emotion: (typeof emotionalStates)[number]) => {
    appendMessages([{ id: nextMsgId(), role: 'user', content: emotion.label }]);
    setShowEmotionalSelect(false);
    startFlow(emotion.flow);
  };

  const handleOptionSelect = (optionId: string, nextStepId: string) => {
    const step = currentFlow?.steps[currentStepId ?? ''];
    const option = step?.options?.find((o) => o.id === optionId);
    if (option) {
      appendMessages([{ id: nextMsgId(), role: 'user', content: option.label }]);
    }

    if (!currentFlow) return;

    if (nextStepId === 'end' && !currentFlow.steps['end']) {
      setCurrentStepId(null);
      setFlowCompleted(true);
      return;
    }

    runFromStep(currentFlow, nextStepId);
  };

  const handleSendMessage = () => {
    const trimmed = userInput.trim();
    if (!trimmed) return;

    appendMessages([{ id: nextMsgId(), role: 'user', content: trimmed }]);
    setUserInput('');

    // Inline crisis-language check runs before any reflection flow
    if (detectCrisisLanguage(trimmed)) {
      setShowEntrySelect(false);
      setShowEmotionalSelect(false);
      appendMessages([
        {
          id: nextMsgId(),
          role: 'crisis',
          content:
            "It sounds like you're carrying something very heavy right now. Dhamma Mirror is a quiet reflection tool, not a crisis service — please reach out to a real person who can support you right now.",
        },
      ]);
      return;
    }

    // If inside an active flow on an input step, advance cleanly
    const currentStep = currentFlow && currentStepId ? currentFlow.steps[currentStepId] : null;
    if (currentFlow && currentStep?.type === 'input' && typeof currentStep.next === 'string') {
      runFromStep(currentFlow, currentStep.next);
      return;
    }

    // If user typed free text from general entry (or after finishing), route intelligently
    const inferred = inferFlowFromFreeText(trimmed);
    if (inferred.flow) {
      setShowEntrySelect(false);
      setShowEmotionalSelect(false);
      startFlow(inferred.flow);
      return;
    }

    // Otherwise offer the guided reflection paths (never loop a canned reply)
    setShowEntrySelect(true);
    setFlowCompleted(false);
    appendMessages([
      {
        id: nextMsgId(),
        role: 'mirror',
        content:
          'Thank you for putting that into words. Which of these feels closest to what would help most right now?',
      },
    ]);
  };

  const handleReset = () => {
    initializeForEntry(entryType);
  };

  const currentStep = currentFlow && currentStepId ? currentFlow.steps[currentStepId] : null;
  const showOptions = currentStep?.type === 'options' && !!currentStep.options?.length && !flowCompleted;

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <div className="border-b border-border/50 bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="h-4 w-4" />
            <span className="text-sm">Back</span>
          </Link>

          <h1 className="font-serif text-lg font-medium">
            {currentFlow ? currentFlow.name : 'The Mirror'}
          </h1>

          <Button variant="ghost" size="sm" onClick={handleReset} className="gap-1.5">
            <RotateCcw className="h-4 w-4" />
            <span className="hidden sm:inline">Start Over</span>
          </Button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-8">
        <div className="container mx-auto max-w-2xl space-y-6">
          {messages.map((message) => {
            if (message.role === 'crisis') {
              return (
                <div key={message.id} className="animate-fade-in">
                  <Card
                    role="alert"
                    className="p-5 border-2 border-amber-500/60 bg-amber-50/90 dark:bg-amber-950/30 space-y-4"
                  >
                    <div className="flex items-start gap-3">
                      <HeartHandshake className="h-5 w-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div className="space-y-2">
                        <p className="font-medium text-foreground">
                          Support is available right now
                        </p>
                        <p className="text-sm text-foreground/90 leading-relaxed">
                          {message.content}
                        </p>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-2.5">
                      {defaultResources.slice(0, 2).map((res) => (
                        <a
                          key={res.name}
                          href={`tel:${res.phone.replace(/\s+/g, '')}`}
                          className="flex items-center gap-2.5 rounded-lg border border-amber-500/40 bg-background px-3.5 py-2.5 hover:bg-muted/60 transition-colors"
                        >
                          <Phone className="h-4 w-4 text-primary shrink-0" />
                          <div>
                            <div className="text-sm font-semibold text-foreground">
                              {res.name}: {res.phone}
                            </div>
                            <div className="text-xs text-muted-foreground">{res.description}</div>
                          </div>
                        </a>
                      ))}
                    </div>

                    <p className="text-xs text-muted-foreground">
                      In an immediate emergency in Australia, call <strong>000</strong>. Outside Australia, visit{' '}
                      <a
                        href="https://www.iasp.info/resources/Crisis_Centres/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline hover:text-foreground"
                      >
                        IASP Crisis Centres
                      </a>{' '}
                      for local 24/7 support.
                    </p>
                  </Card>
                </div>
              );
            }

            return (
              <div
                key={message.id}
                className={cn(
                  'animate-fade-in',
                  message.role === 'user' ? 'flex justify-end' : 'flex justify-start'
                )}
              >
                <div
                  className={cn(
                    'max-w-[85%] rounded-2xl px-5 py-4 whitespace-pre-line leading-relaxed',
                    message.role === 'user'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card border border-border/50 text-foreground'
                  )}
                >
                  {message.content}
                </div>
              </div>
            );
          })}

          {/* General Entry Path Selection */}
          {showEntrySelect && (
            <div className="space-y-2 animate-slide-up">
              {entryChoices.map((choice) => (
                <Card
                  key={choice.id}
                  onClick={() => handleEntryChoice(choice)}
                  className="p-4 cursor-pointer hover:bg-muted/50 hover:border-primary/40 transition-all"
                >
                  <p className="text-foreground">{choice.label}</p>
                </Card>
              ))}
            </div>
          )}

          {/* Emotional State Selection */}
          {showEmotionalSelect && (
            <div className="space-y-2 animate-slide-up">
              {emotionalStates.map((emotion) => (
                <Card
                  key={emotion.id}
                  onClick={() => handleEmotionalSelect(emotion)}
                  className="p-4 cursor-pointer hover:bg-muted/50 hover:border-primary/40 transition-all"
                >
                  <p className="text-foreground">{emotion.label}</p>
                </Card>
              ))}
            </div>
          )}

          {/* Flow Options */}
          {showOptions && currentStep?.options && (
            <div className="space-y-2 animate-slide-up">
              {currentStep.options.map((option) => (
                <Card
                  key={option.id}
                  onClick={() => handleOptionSelect(option.id, option.next)}
                  className="p-4 cursor-pointer hover:bg-muted/50 hover:border-primary/40 transition-all"
                >
                  <p className="text-foreground">{option.label}</p>
                  {option.description && (
                    <p className="text-sm text-muted-foreground mt-1">{option.description}</p>
                  )}
                </Card>
              ))}
            </div>
          )}

          {/* Post-reflection helpful next actions */}
          {flowCompleted && (
            <div className="flex flex-wrap gap-3 pt-2 animate-fade-in">
              <Button variant="outline" size="sm" onClick={handleReset} className="gap-1.5">
                <RotateCcw className="h-4 w-4" />
                Start another reflection
              </Button>
              <Link to="/vault">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Lock className="h-4 w-4" />
                  Open 24-Hour Vault
                </Button>
              </Link>
              <Link to="/suttas">
                <Button variant="outline" size="sm" className="gap-1.5">
                  <BookOpen className="h-4 w-4" />
                  Explore Suttas
                </Button>
              </Link>
            </div>
          )}

          <div ref={endRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="border-t border-border/50 bg-background p-4">
        <div className="container mx-auto max-w-2xl">
          <div className="flex gap-3">
            <Textarea
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder="Write your response... (Enter to send)"
              className="min-h-[52px] max-h-[150px] resize-none"
              rows={1}
            />
            <Button
              onClick={handleSendMessage}
              disabled={!userInput.trim()}
              size="icon"
              aria-label="Send message"
              className="h-[52px] w-[52px] shrink-0"
            >
              <Send className="h-5 w-5" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Everything stays in your browser. Nothing is sent to any server.
          </p>
        </div>
      </div>
    </div>
  );
}
