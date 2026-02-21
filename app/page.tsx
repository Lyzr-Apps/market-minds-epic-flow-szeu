'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn, generateUUID } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  RiSendPlaneFill,
  RiAddLine,
  RiMenuLine,
  RiCloseLine,
  RiFileDownloadLine,
  RiSearchLine,
  RiBarChartBoxLine,
  RiTeamLine,
  RiMoneyDollarCircleLine,
  RiLightbulbLine,
  RiBookOpenLine,
  RiArrowDownSLine,
  RiArrowUpSLine,
  RiTimeLine,
  RiDeleteBinLine,
  RiFileTextLine,
  RiAlertLine,
  RiListCheck,
  RiLinksLine,
  RiRefreshLine
} from 'react-icons/ri'

// ─── Constants ─────────────────────────────────────────────────────────────────

const AGENT_ID = '6999693333bee1a8dbeac37b'

const LOADING_PHASES = [
  'Analyzing your research parameters...',
  'Sizing the market opportunity...',
  'Mapping the competitive landscape...',
  'Tracking customer demand signals...',
  'Scanning funding activity...',
  'Synthesizing strategic recommendations...',
  'Generating your investor-ready report...'
]

const REPORT_SECTIONS = [
  { key: 'executive_summary', label: 'Executive Summary', icon: RiBookOpenLine },
  { key: 'assumptions', label: 'Assumptions', icon: RiListCheck },
  { key: 'market_opportunity', label: 'Market Opportunity', icon: RiBarChartBoxLine },
  { key: 'competitive_landscape', label: 'Competitive Landscape', icon: RiTeamLine },
  { key: 'demand_signals', label: 'Demand Signals', icon: RiSearchLine },
  { key: 'funding_snapshot', label: 'Funding Snapshot', icon: RiMoneyDollarCircleLine },
  { key: 'strategic_recommendations', label: 'Strategic Recommendations', icon: RiLightbulbLine },
  { key: 'sources', label: 'Sources', icon: RiLinksLine },
] as const

// ─── Types ─────────────────────────────────────────────────────────────────────

interface ReportData {
  executive_summary?: string
  assumptions?: string
  market_opportunity?: string
  competitive_landscape?: string
  demand_signals?: string
  funding_snapshot?: string
  strategic_recommendations?: string
  sources?: string
  report_title?: string
  conversation_response?: string
}

interface ChatMessage {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: string
  isReport?: boolean
  reportData?: ReportData
  pdfUrl?: string
}

interface Session {
  id: string
  name: string
  date: string
  industry: string
  messages: ChatMessage[]
}

// ─── Sample Data ───────────────────────────────────────────────────────────────

const SAMPLE_MESSAGES: ChatMessage[] = [
  {
    id: 'sample-1',
    role: 'agent',
    content: 'Welcome to MarketMinds! I am your AI research coordinator. Tell me about the startup or market you want to research. What industry are they in, what problem are they solving, and who is their target customer?',
    timestamp: new Date().toISOString(),
  },
  {
    id: 'sample-2',
    role: 'user',
    content: 'I am researching a B2B SaaS startup in the AI-powered code review space. They help engineering teams automate code quality analysis using large language models. Target market is mid-size to enterprise software companies with 50+ developers.',
    timestamp: new Date().toISOString(),
  },
  {
    id: 'sample-3',
    role: 'agent',
    content: 'Great context! The AI code review market is a fast-growing segment within DevOps tooling. To build a comprehensive report, I need a few more details:\n\n1. **Geography focus** -- Are they targeting a specific region (US, Europe, Global)?\n2. **Pricing model** -- Do you know their pricing approach (per-seat, per-repo, usage-based)?\n3. **Stage** -- Are they pre-seed, seed, Series A, or later?\n4. **Known competitors** -- Any specific competitors you want me to benchmark against?',
    timestamp: new Date().toISOString(),
  },
  {
    id: 'sample-4',
    role: 'user',
    content: 'They are US-focused initially but plan to expand to Europe. Per-seat pricing at $29/developer/month. Currently at Seed stage raising a $4M round. Main competitors include CodeClimate, Codacy, and Sourcery.',
    timestamp: new Date().toISOString(),
  },
  {
    id: 'sample-5',
    role: 'agent',
    content: 'I have all the information I need to generate a comprehensive market research report. Here is a summary of what I will analyze:\n\n- **Market Sizing**: TAM/SAM/SOM for AI-powered code review\n- **Competitive Analysis**: CodeClimate, Codacy, Sourcery + emerging players\n- **Demand Signals**: Developer tool adoption trends, enterprise AI spend\n- **Funding Landscape**: Recent raises in DevTools/AI space\n- **Strategic Recommendations**: Positioning, GTM, and growth levers\n\nWhenever you are ready, click "Generate Report" to start the full analysis.',
    timestamp: new Date().toISOString(),
  },
]

const SAMPLE_REPORT_DATA: ReportData = {
  report_title: 'AI-Powered Code Review: Market Intelligence Report',
  executive_summary: '## Executive Summary\n\nThe AI-powered code review market represents a significant opportunity within the broader $15.7B DevOps tools market. With increasing pressure on engineering teams to ship faster while maintaining code quality, automated code review solutions powered by LLMs are experiencing rapid adoption.\n\n**Key findings:**\n- The global code review tools market is projected to grow at 18.5% CAGR through 2028\n- AI-assisted development tools saw 340% growth in enterprise adoption in 2024\n- The target startup is well-positioned in a market transitioning from rule-based to AI-native solutions\n- Per-seat pricing at $29/dev/month is competitive and aligns with market expectations',
  assumptions: '## Key Assumptions\n\n- **Market Definition**: AI-powered code review tools that leverage machine learning and LLMs for automated code analysis, bug detection, and quality recommendations\n- **Target Segment**: Mid-size to enterprise software companies with 50+ developers, US-focused with European expansion planned\n- **Competitive Set**: Direct competitors (CodeClimate, Codacy, Sourcery) plus adjacent players (GitHub Copilot, SonarQube)\n- **Time Horizon**: 3-5 year market projections based on current growth trajectories\n- **Pricing Benchmark**: $20-45/developer/month range for comparable tools',
  market_opportunity: '## Market Opportunity\n\n### Total Addressable Market (TAM)\n**$8.2 Billion** -- Global market for developer productivity and code quality tools across all segments\n\n### Serviceable Addressable Market (SAM)\n**$2.1 Billion** -- AI-powered code review and analysis tools for enterprise software teams in US and Europe\n\n### Serviceable Obtainable Market (SOM)\n**$180 Million** -- Realistic capture opportunity in US mid-market/enterprise within 3-5 years\n\n**Growth Drivers:**\n- 73% of engineering leaders plan to adopt AI coding tools by 2026\n- Average developer time spent on code review: 6.4 hours/week (ripe for automation)\n- Enterprise security compliance requirements driving automated code analysis adoption\n- GitHub Copilot normalized AI-assisted development, creating pull-through demand\n\n**Key Metrics:**\n- Developer tool market CAGR: 18.5%\n- AI developer tools segment CAGR: 34.2%\n- Average contract value in target segment: $45,000/year',
  competitive_landscape: '## Competitive Landscape\n\n### Direct Competitors\n\n| Company | Founded | Funding | Pricing | Key Differentiator |\n|---------|---------|---------|---------|-------------------|\n| **CodeClimate** | 2013 | $16M Series A | $25/dev/mo | Engineering metrics + quality |\n| **Codacy** | 2014 | $8.5M Series A | $18/dev/mo | Multi-language coverage |\n| **Sourcery** | 2018 | $5.2M Seed | $12/dev/mo | Python-focused AI refactoring |\n| **DeepSource** | 2019 | $4.8M Seed | $20/dev/mo | Autofix capabilities |\n\n### Adjacent Competitors\n- **GitHub Copilot** -- AI pair programming (not focused on review)\n- **SonarQube** -- Legacy rule-based analysis (limited AI)\n- **Snyk** -- Security-focused code scanning\n\n### Competitive Positioning\nThe target startup has a differentiated position by combining:\n1. LLM-native architecture (vs. rule-based incumbents)\n2. Full-context repository understanding\n3. Enterprise-grade security and compliance features\n4. Integration with existing CI/CD pipelines',
  demand_signals: '## Customer Demand Signals\n\n### Market Indicators\n- **Search Volume**: "AI code review" queries grew 420% YoY on Google Trends\n- **Job Postings**: 67% increase in "AI DevOps" and "ML Engineering" roles\n- **Community Activity**: r/programming discussions about AI review tools up 285%\n- **Enterprise RFPs**: 3x increase in procurement requests for automated code analysis\n\n### Customer Pain Points\n1. **Review bottleneck** -- Senior developers spend 30%+ time reviewing junior code\n2. **Consistency** -- Human reviews vary in quality across team members\n3. **Speed** -- Average PR review cycle: 2.3 days (target: <4 hours with AI)\n4. **Knowledge gaps** -- Reviewers miss domain-specific issues outside their expertise\n\n### Adoption Patterns\n- Companies adopting AI code review see 47% reduction in bug escape rate\n- Average ROI: $2,400/developer/year in time savings\n- Top adoption triggers: security incident, scaling team, compliance audit\n- Champions: Engineering managers and VP Engineering (not individual developers)',
  funding_snapshot: '## Funding Snapshot\n\n### Recent Raises in AI Developer Tools\n- **Tabnine** -- $25M Series B (2023) -- AI code completion\n- **Codeium** -- $65M Series B (2024) -- AI coding assistant\n- **Qodo (CodiumAI)** -- $40M Series A (2024) -- AI testing and review\n- **Sourcegraph** -- $225M Series D (2023) -- Code intelligence platform\n\n### Investment Trends\n- AI developer tools attracted $2.8B in VC funding in 2024\n- Median seed round in AI DevTools: $4.5M (aligns with target raise)\n- Average seed valuation: $20-30M pre-money\n- Key investors: Sequoia, a16z, Index Ventures, Lightspeed active in space\n\n### Valuation Benchmarks\n- Seed-stage AI DevTools: 20-40x ARR multiple\n- Series A targets: $2M+ ARR, 3x YoY growth, <120% net dollar retention\n- Comparable exits: Semmle acquired by GitHub ($300M+), Veracode ($2.5B PE buyout)',
  strategic_recommendations: '## Strategic Recommendations\n\n### 1. Go-to-Market Strategy\n- **Land**: Target engineering teams of 50-200 developers with free trial (10 seats)\n- **Expand**: Usage-based expansion within organizations through champion-led adoption\n- **Differentiate**: Position as "AI-native" versus legacy rule-based tools\n\n### 2. Product Priorities\n- Invest in multi-language support (top request from enterprise buyers)\n- Build SOC2 and GDPR compliance features before European expansion\n- Develop IDE integrations (VS Code, JetBrains) for real-time review\n\n### 3. Competitive Moats\n- Proprietary training data from anonymized code review feedback loops\n- Enterprise relationship lock-in through custom rule configurations\n- Network effects from cross-repository pattern learning\n\n### 4. Fundraising Positioning\n- Lead with "AI-native" narrative against legacy competitors\n- Highlight 420% growth in market demand signals\n- Benchmark against Qodo/CodiumAI valuation ($40M at Series A)\n- Target 18-month runway to Series A milestone ($2M ARR)\n\n### 5. Risk Factors\n- GitHub Copilot expanding into code review (platform risk)\n- Open-source LLM alternatives reducing barrier to entry\n- Enterprise AI procurement cycles lengthening due to security concerns',
  sources: '## Sources\n\n- Gartner, "Market Guide for AI-Augmented Development," 2024\n- McKinsey Global Institute, "The Economic Potential of Generative AI," 2024\n- Stack Overflow Developer Survey 2024\n- PitchBook VC Activity Reports, Q1-Q4 2024\n- Crunchbase Funding Data for Developer Tools Sector\n- GitHub State of the Octoverse 2024\n- Forrester, "The Total Economic Impact of AI Code Review," 2024\n- Company press releases and investor presentations (CodeClimate, Codacy, Sourcery)\n- Google Trends data analysis for developer tool search queries\n- LinkedIn Talent Insights for AI/ML engineering job market data',
  conversation_response: '',
}

const SAMPLE_SESSIONS: Session[] = [
  {
    id: 'sample-session-1',
    name: 'AI Code Review SaaS',
    date: new Date().toISOString(),
    industry: 'DevTools',
    messages: [],
  },
  {
    id: 'sample-session-2',
    name: 'FinTech Payment Platform',
    date: new Date(Date.now() - 86400000).toISOString(),
    industry: 'FinTech',
    messages: [],
  },
  {
    id: 'sample-session-3',
    name: 'HealthTech Diagnostics AI',
    date: new Date(Date.now() - 172800000).toISOString(),
    industry: 'HealthTech',
    messages: [],
  },
]

// ─── Markdown Renderer ─────────────────────────────────────────────────────────

function formatInline(text: string): React.ReactNode {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-foreground">
        {part}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

function renderMarkdown(text: string): React.ReactNode {
  if (!text) return null
  return (
    <div className="space-y-2 leading-relaxed tracking-wide">
      {text.split('\n').map((line, i) => {
        const trimmed = line.trim()
        if (trimmed.startsWith('### '))
          return (
            <h4 key={i} className="font-serif font-semibold text-sm mt-4 mb-1 text-foreground">
              {formatInline(trimmed.slice(4))}
            </h4>
          )
        if (trimmed.startsWith('## '))
          return (
            <h3 key={i} className="font-serif font-semibold text-base mt-4 mb-2 text-foreground">
              {formatInline(trimmed.slice(3))}
            </h3>
          )
        if (trimmed.startsWith('# '))
          return (
            <h2 key={i} className="font-serif font-bold text-lg mt-5 mb-2 text-foreground">
              {formatInline(trimmed.slice(2))}
            </h2>
          )
        if (trimmed.startsWith('- ') || trimmed.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">
              {formatInline(trimmed.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(trimmed))
          return (
            <li key={i} className="ml-4 list-decimal text-sm text-muted-foreground">
              {formatInline(trimmed.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
          return renderTableRow(trimmed, i)
        }
        if (!trimmed) return <div key={i} className="h-2" />
        return (
          <p key={i} className="text-sm text-muted-foreground">
            {formatInline(trimmed)}
          </p>
        )
      })}
    </div>
  )
}

function renderTableRow(line: string, key: number): React.ReactNode {
  const cells = line.split('|').filter((c) => c.trim() !== '')
  if (cells.every((c) => /^[-\s:]+$/.test(c.trim()))) return null
  const isHeader = cells.some((c) => /^\*\*.*\*\*$/.test(c.trim()))
  return (
    <div
      key={key}
      className={cn(
        'grid gap-2 px-3 py-2 text-xs rounded',
        isHeader ? 'bg-muted/60 font-semibold text-foreground' : 'bg-transparent text-muted-foreground'
      )}
      style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }}
    >
      {cells.map((cell, ci) => (
        <span key={ci} className="truncate">
          {formatInline(cell.trim())}
        </span>
      ))}
    </div>
  )
}

// ─── Typing Indicator ──────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-center gap-2 px-4 py-3">
      <div className="flex gap-1">
        <span className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '0ms' }} />
        <span className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '150ms' }} />
        <span className="w-2 h-2 rounded-full bg-muted-foreground animate-bounce" style={{ animationDelay: '300ms' }} />
      </div>
      <span className="text-xs text-muted-foreground">MarketMinds is thinking...</span>
    </div>
  )
}

// ─── Loading Skeleton for Report ────────────────────────────────────────────────

function ReportLoadingSkeleton({ phase }: { phase: string }) {
  return (
    <Card className="w-full border-border bg-card shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-muted animate-pulse flex items-center justify-center">
            <RiSearchLine className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="flex-1">
            <Skeleton className="h-5 w-48 mb-2" />
            <p className="text-xs text-muted-foreground animate-pulse">{phase}</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
        <div className="grid grid-cols-3 gap-3 mt-4">
          <Skeleton className="h-20 rounded-lg" />
          <Skeleton className="h-20 rounded-lg" />
          <Skeleton className="h-20 rounded-lg" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
      </CardContent>
    </Card>
  )
}

// ─── Report Section Component ───────────────────────────────────────────────────

function ReportSection({
  sectionKey,
  label,
  icon: Icon,
  content,
  defaultOpen,
  onVisible,
}: {
  sectionKey: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  content: string
  defaultOpen?: boolean
  onVisible?: (key: string) => void
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen ?? false)
  const sectionRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!onVisible || !sectionRef.current) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          onVisible(sectionKey)
        }
      },
      { threshold: 0.3 }
    )
    observer.observe(sectionRef.current)
    return () => observer.disconnect()
  }, [sectionKey, onVisible])

  if (!content) return null

  return (
    <div ref={sectionRef} id={`report-section-${sectionKey}`}>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <button className="w-full flex items-center justify-between p-4 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors duration-200 group">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center">
                <Icon className="w-4 h-4 text-accent-foreground" />
              </div>
              <span className="font-serif font-semibold text-sm text-foreground tracking-wide">{label}</span>
            </div>
            {isOpen ? (
              <RiArrowUpSLine className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
            ) : (
              <RiArrowDownSLine className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
            )}
          </button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <div className="px-4 py-4 border-l-2 border-accent/30 ml-4 mt-2">
            {renderMarkdown(content)}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </div>
  )
}

// ─── Report Card Component ──────────────────────────────────────────────────────

function ReportCard({
  reportData,
  pdfUrl,
  onSectionVisible,
}: {
  reportData: ReportData
  pdfUrl?: string | null
  onSectionVisible?: (key: string) => void
}) {
  const title = reportData?.report_title ?? 'Market Research Report'

  const tamMatch = reportData?.market_opportunity?.match(/\$[\d.]+\s*(?:Billion|Million|B|M)/gi)
  const metrics: { label: string; value: string }[] = []
  if (Array.isArray(tamMatch) && tamMatch.length >= 3) {
    metrics.push({ label: 'TAM', value: tamMatch[0] ?? '' })
    metrics.push({ label: 'SAM', value: tamMatch[1] ?? '' })
    metrics.push({ label: 'SOM', value: tamMatch[2] ?? '' })
  } else if (Array.isArray(tamMatch) && tamMatch.length > 0) {
    tamMatch.forEach((val, idx) => {
      const labels = ['TAM', 'SAM', 'SOM']
      metrics.push({ label: labels[idx] ?? `Metric ${idx + 1}`, value: val })
    })
  }

  return (
    <Card className="w-full border-border bg-card shadow-xl overflow-hidden">
      <CardHeader className="pb-4 bg-gradient-to-r from-card to-secondary/30">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <Badge className="mb-3 bg-accent text-accent-foreground text-xs tracking-wide">
              <RiFileTextLine className="w-3 h-3 mr-1" />
              Research Report
            </Badge>
            <CardTitle className="font-serif text-xl tracking-wide leading-relaxed text-foreground">
              {title}
            </CardTitle>
            <CardDescription className="mt-1 text-xs tracking-wide">
              Generated by MarketMinds AI
            </CardDescription>
          </div>
          {pdfUrl && (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-accent text-accent-foreground text-sm font-medium hover:bg-accent/80 transition-colors duration-200 ring-2 ring-accent/30"
            >
              <RiFileDownloadLine className="w-4 h-4" />
              PDF
            </a>
          )}
        </div>

        {metrics.length > 0 && (
          <div className="grid grid-cols-3 gap-3 mt-4">
            {metrics.map((m) => (
              <div key={m.label} className="rounded-lg bg-muted/60 border border-border p-3 text-center">
                <p className="text-xs text-muted-foreground font-sans tracking-wider uppercase mb-1">{m.label}</p>
                <p className="text-lg font-serif font-bold text-foreground">{m.value}</p>
              </div>
            ))}
          </div>
        )}
      </CardHeader>
      <CardContent className="pt-4 space-y-3">
        {REPORT_SECTIONS.map((section) => (
          <ReportSection
            key={section.key}
            sectionKey={section.key}
            label={section.label}
            icon={section.icon}
            content={(reportData as Record<string, string>)?.[section.key] ?? ''}
            defaultOpen={section.key === 'executive_summary'}
            onVisible={onSectionVisible}
          />
        ))}
      </CardContent>
    </Card>
  )
}

// ─── Chat Message Component ─────────────────────────────────────────────────────

function ChatMessageBubble({
  message,
  onSectionVisible,
}: {
  message: ChatMessage
  onSectionVisible?: (key: string) => void
}) {
  const isUser = message.role === 'user'

  if (message.isReport && message.reportData) {
    return (
      <div className="w-full py-4">
        <ReportCard
          reportData={message.reportData}
          pdfUrl={message.pdfUrl}
          onSectionVisible={onSectionVisible}
        />
      </div>
    )
  }

  return (
    <div className={cn('flex w-full py-2', isUser ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed tracking-wide',
          isUser
            ? 'bg-secondary text-secondary-foreground rounded-br-sm'
            : 'bg-card border border-border shadow-md text-card-foreground rounded-bl-sm'
        )}
      >
        {isUser ? (
          <p>{message.content}</p>
        ) : (
          renderMarkdown(message.content)
        )}
        <p className="text-[10px] text-muted-foreground mt-2 select-none">
          {formatTimestamp(message.timestamp)}
        </p>
      </div>
    </div>
  )
}

// ─── Utilities ──────────────────────────────────────────────────────────────────

function formatTimestamp(ts: string): string {
  try {
    const date = new Date(ts)
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

// ─── Error Boundary ─────────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <RiAlertLine className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Table of Contents Panel ────────────────────────────────────────────────────

function TocPanel({
  activeSection,
  onSectionClick,
}: {
  activeSection: string
  onSectionClick: (key: string) => void
}) {
  return (
    <div className="w-64 flex-shrink-0 border-l border-border bg-card/50 p-4 hidden lg:block">
      <h3 className="font-serif font-semibold text-sm text-foreground mb-4 tracking-wide">
        Table of Contents
      </h3>
      <nav className="space-y-1">
        {REPORT_SECTIONS.map((section) => {
          const Icon = section.icon
          const isActive = activeSection === section.key
          return (
            <button
              key={section.key}
              onClick={() => onSectionClick(section.key)}
              className={cn(
                'w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all duration-200 text-left',
                isActive
                  ? 'bg-accent text-accent-foreground font-medium'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
              )}
            >
              <Icon className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate">{section.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}

// ─── Sidebar Session Item ───────────────────────────────────────────────────────

function SessionItem({
  session,
  isActive,
  onClick,
  onDelete,
}: {
  session: Session
  isActive: boolean
  onClick: () => void
  onDelete: () => void
}) {
  const dateStr = (() => {
    try {
      return new Date(session.date).toLocaleDateString([], { month: 'short', day: 'numeric' })
    } catch {
      return ''
    }
  })()

  return (
    <div
      className={cn(
        'group flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-200',
        isActive
          ? 'bg-accent/20 border border-accent/30'
          : 'hover:bg-secondary/50'
      )}
      onClick={onClick}
    >
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{session.name || 'Untitled Research'}</p>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
            <RiTimeLine className="w-3 h-3" />
            {dateStr}
          </span>
          {session.industry && (
            <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 border-accent/40 text-accent-foreground">
              {session.industry}
            </Badge>
          )}
        </div>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation()
          onDelete()
        }}
        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-destructive/20 transition-all duration-200"
        title="Delete session"
      >
        <RiDeleteBinLine className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive" />
      </button>
    </div>
  )
}

// ─── Main Page ──────────────────────────────────────────────────────────────────

export default function Page() {
  // State
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [currentSessionId, setCurrentSessionId] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)
  const [isGeneratingReport, setIsGeneratingReport] = useState(false)
  const [showSidebar, setShowSidebar] = useState(true)
  const [inputValue, setInputValue] = useState('')
  const [exchangeCount, setExchangeCount] = useState(0)
  const [activeReportSection, setActiveReportSection] = useState('executive_summary')
  const [hasReport, setHasReport] = useState(false)
  const [showSampleData, setShowSampleData] = useState(false)
  const [loadingPhase, setLoadingPhase] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)

  const chatEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const loadingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Initialize
  useEffect(() => {
    setMounted(true)
    const storedSessions = localStorage.getItem('marketminds_sessions')
    if (storedSessions) {
      try {
        const parsed = JSON.parse(storedSessions)
        if (Array.isArray(parsed)) {
          setSessions(parsed)
        }
      } catch {
        // ignore
      }
    }
    const newId = generateUUID()
    setCurrentSessionId(newId)
  }, [])

  // Persist sessions
  useEffect(() => {
    if (mounted && sessions.length > 0) {
      localStorage.setItem('marketminds_sessions', JSON.stringify(sessions))
    }
  }, [sessions, mounted])

  // Auto-scroll
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, isLoading])

  // Loading phase animation
  useEffect(() => {
    if (isGeneratingReport) {
      setLoadingPhase(0)
      loadingIntervalRef.current = setInterval(() => {
        setLoadingPhase((prev) => {
          if (prev >= LOADING_PHASES.length - 1) return prev
          return prev + 1
        })
      }, 3000)
    } else {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current)
        loadingIntervalRef.current = null
      }
    }
    return () => {
      if (loadingIntervalRef.current) {
        clearInterval(loadingIntervalRef.current)
      }
    }
  }, [isGeneratingReport])

  // Sample data toggle
  const displayMessages = showSampleData && messages.length === 0
    ? [...SAMPLE_MESSAGES, {
        id: 'sample-report',
        role: 'agent' as const,
        content: '',
        timestamp: new Date().toISOString(),
        isReport: true,
        reportData: SAMPLE_REPORT_DATA,
        pdfUrl: '#',
      }]
    : messages

  const displaySessions = showSampleData && sessions.length === 0
    ? SAMPLE_SESSIONS
    : sessions

  const displayHasReport = showSampleData && messages.length === 0 ? true : hasReport

  // Handlers
  const handleSend = useCallback(async (message: string) => {
    if (!message.trim() || isLoading) return

    setError(null)
    const userMsg: ChatMessage = {
      id: generateUUID(),
      role: 'user',
      content: message.trim(),
      timestamp: new Date().toISOString(),
    }
    setMessages((prev) => [...prev, userMsg])
    setInputValue('')
    setIsLoading(true)
    setActiveAgentId(AGENT_ID)

    const isReportRequest = message.toLowerCase().includes('generate') && message.toLowerCase().includes('report')
    if (isReportRequest) {
      setIsGeneratingReport(true)
    }

    try {
      const result = await callAIAgent(message, AGENT_ID, { session_id: currentSessionId })

      if (result.success) {
        const data = result?.response?.result ?? {}
        const isReport = typeof data?.executive_summary === 'string' && data.executive_summary.length > 20

        if (isReport) {
          const pdfFiles = result?.module_outputs?.artifact_files
          const pdfUrl = Array.isArray(pdfFiles) && pdfFiles.length > 0 ? pdfFiles[0]?.file_url ?? null : null

          const reportMsg: ChatMessage = {
            id: generateUUID(),
            role: 'agent',
            content: '',
            timestamp: new Date().toISOString(),
            isReport: true,
            reportData: data as ReportData,
            pdfUrl: pdfUrl ?? undefined,
          }
          setMessages((prev) => [...prev, reportMsg])
          setHasReport(true)
          setExchangeCount((prev) => prev + 1)

          // Save session
          const sessionName = data?.report_title ?? message.slice(0, 40)
          const industry = extractIndustry(message)
          setSessions((prev) => {
            const existing = prev.findIndex((s) => s.id === currentSessionId)
            const updatedSession: Session = {
              id: currentSessionId,
              name: typeof sessionName === 'string' ? sessionName : 'Research Session',
              date: new Date().toISOString(),
              industry,
              messages: [],
            }
            if (existing >= 0) {
              const copy = [...prev]
              copy[existing] = updatedSession
              return copy
            }
            return [updatedSession, ...prev]
          })
        } else {
          const text = data?.conversation_response ?? data?.message ?? ''
          const agentMsg: ChatMessage = {
            id: generateUUID(),
            role: 'agent',
            content: typeof text === 'string' ? text : String(text),
            timestamp: new Date().toISOString(),
          }
          setMessages((prev) => [...prev, agentMsg])
          setExchangeCount((prev) => prev + 1)

          // Save/update session on first exchange
          if (exchangeCount === 0) {
            const industry = extractIndustry(message)
            setSessions((prev) => {
              const existing = prev.findIndex((s) => s.id === currentSessionId)
              const updatedSession: Session = {
                id: currentSessionId,
                name: message.slice(0, 50),
                date: new Date().toISOString(),
                industry,
                messages: [],
              }
              if (existing >= 0) {
                const copy = [...prev]
                copy[existing] = updatedSession
                return copy
              }
              return [updatedSession, ...prev]
            })
          }
        }
      } else {
        setError(result?.error ?? 'An error occurred while processing your request.')
        const errorMsg: ChatMessage = {
          id: generateUUID(),
          role: 'agent',
          content: 'We couldn\'t complete the research. Please try again.',
          timestamp: new Date().toISOString(),
        }
        setMessages((prev) => [...prev, errorMsg])
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.')
      const errorMsg: ChatMessage = {
        id: generateUUID(),
        role: 'agent',
        content: 'We couldn\'t complete the research. Please try again.',
        timestamp: new Date().toISOString(),
      }
      setMessages((prev) => [...prev, errorMsg])
    } finally {
      setIsLoading(false)
      setIsGeneratingReport(false)
      setActiveAgentId(null)
    }
  }, [isLoading, currentSessionId, exchangeCount])

  const handleGenerateReport = useCallback(() => {
    handleSend('Please generate the comprehensive research report based on all the information I have provided.')
  }, [handleSend])

  const handleNewResearch = useCallback(() => {
    const newId = generateUUID()
    setCurrentSessionId(newId)
    setMessages([])
    setExchangeCount(0)
    setHasReport(false)
    setError(null)
    setInputValue('')
    inputRef.current?.focus()
  }, [])

  const handleDeleteSession = useCallback((sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId))
    if (sessionId === currentSessionId) {
      handleNewResearch()
    }
  }, [currentSessionId, handleNewResearch])

  const handleLoadSession = useCallback((session: Session) => {
    setCurrentSessionId(session.id)
    setMessages(Array.isArray(session.messages) ? session.messages : [])
    setExchangeCount(0)
    setHasReport(false)
    setError(null)
  }, [])

  const handleSectionClick = useCallback((key: string) => {
    const el = document.getElementById(`report-section-${key}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      setActiveReportSection(key)
    }
  }, [])

  const handleSectionVisible = useCallback((key: string) => {
    setActiveReportSection(key)
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend(inputValue)
    }
  }, [handleSend, inputValue])

  // Don't render until mounted (avoids hydration issues with localStorage)
  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-accent border-t-transparent animate-spin" />
          <span className="text-muted-foreground text-sm">Loading MarketMinds...</span>
        </div>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen h-screen bg-background text-foreground flex flex-col overflow-hidden">
        {/* ─── Header ─────────────────────────────────────────────── */}
        <header className="h-14 flex-shrink-0 border-b border-border bg-card/80 backdrop-blur-sm flex items-center justify-between px-4 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowSidebar(!showSidebar)}
              className="p-2 rounded-lg hover:bg-secondary transition-colors duration-200"
              title="Toggle sidebar"
            >
              {showSidebar ? (
                <RiCloseLine className="w-5 h-5 text-muted-foreground" />
              ) : (
                <RiMenuLine className="w-5 h-5 text-muted-foreground" />
              )}
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
                <RiSearchLine className="w-4 h-4 text-accent-foreground" />
              </div>
              <h1 className="font-serif text-lg font-bold tracking-wide text-foreground">MarketMinds</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={showSampleData}
                onCheckedChange={setShowSampleData}
              />
            </div>
          </div>
        </header>

        {/* ─── Body ───────────────────────────────────────────────── */}
        <div className="flex flex-1 overflow-hidden">
          {/* ─── Sidebar ──────────────────────────────────────────── */}
          {showSidebar && (
            <aside className="w-72 flex-shrink-0 border-r border-border bg-card/30 flex flex-col overflow-hidden">
              <div className="p-4">
                <Button
                  onClick={handleNewResearch}
                  className="w-full bg-accent text-accent-foreground hover:bg-accent/80 transition-colors duration-200"
                >
                  <RiAddLine className="w-4 h-4 mr-2" />
                  New Research
                </Button>
              </div>
              <Separator className="bg-border" />
              <div className="px-4 py-3">
                <p className="text-xs text-muted-foreground tracking-wider uppercase font-medium">History</p>
              </div>
              <ScrollArea className="flex-1 px-3">
                {displaySessions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                    <RiSearchLine className="w-8 h-8 text-muted-foreground/40 mb-3" />
                    <p className="text-sm text-muted-foreground">No research yet -- start your first one!</p>
                  </div>
                ) : (
                  <div className="space-y-1 pb-4">
                    {displaySessions.map((session) => (
                      <SessionItem
                        key={session.id}
                        session={session}
                        isActive={session.id === currentSessionId}
                        onClick={() => handleLoadSession(session)}
                        onDelete={() => handleDeleteSession(session.id)}
                      />
                    ))}
                  </div>
                )}
              </ScrollArea>

              {/* Agent Info */}
              <div className="p-3 border-t border-border">
                <div className="rounded-lg bg-secondary/50 p-3">
                  <p className="text-[10px] text-muted-foreground tracking-wider uppercase mb-2">Powered by</p>
                  <div className="flex items-center gap-2">
                    <div className={cn('w-2 h-2 rounded-full flex-shrink-0', activeAgentId ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/40')} />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">MarketMinds Coordinator</p>
                      <p className="text-[10px] text-muted-foreground truncate">Market research & analysis</p>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          )}

          {/* ─── Main Chat Area ───────────────────────────────────── */}
          <main className="flex-1 flex flex-col overflow-hidden min-w-0">
            {/* Chat messages */}
            <ScrollArea className="flex-1">
              <div className="max-w-3xl mx-auto px-4 py-6 space-y-2">
                {/* Welcome message when no messages */}
                {displayMessages.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-accent/20 flex items-center justify-center mb-6">
                      <RiSearchLine className="w-8 h-8 text-accent-foreground" />
                    </div>
                    <h2 className="font-serif text-2xl font-bold text-foreground tracking-wide mb-3">
                      Welcome to MarketMinds
                    </h2>
                    <p className="text-sm text-muted-foreground max-w-md leading-relaxed mb-6">
                      Your AI-powered market research assistant. Describe your startup, market, or investment thesis, and I will generate a comprehensive, investor-ready research report.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-lg">
                      <button
                        onClick={() => setInputValue('I am researching a B2B SaaS startup in the AI-powered analytics space')}
                        className="p-3 rounded-lg bg-secondary/60 hover:bg-secondary border border-border text-left transition-colors duration-200"
                      >
                        <RiBarChartBoxLine className="w-4 h-4 text-accent-foreground mb-1.5" />
                        <p className="text-xs text-foreground font-medium">SaaS Analytics</p>
                        <p className="text-[10px] text-muted-foreground">AI-powered BI platform</p>
                      </button>
                      <button
                        onClick={() => setInputValue('I want to explore the market for an EV charging infrastructure startup')}
                        className="p-3 rounded-lg bg-secondary/60 hover:bg-secondary border border-border text-left transition-colors duration-200"
                      >
                        <RiLightbulbLine className="w-4 h-4 text-accent-foreground mb-1.5" />
                        <p className="text-xs text-foreground font-medium">CleanTech</p>
                        <p className="text-[10px] text-muted-foreground">EV charging network</p>
                      </button>
                      <button
                        onClick={() => setInputValue('Analyze the market for a digital health platform focused on remote patient monitoring')}
                        className="p-3 rounded-lg bg-secondary/60 hover:bg-secondary border border-border text-left transition-colors duration-200"
                      >
                        <RiTeamLine className="w-4 h-4 text-accent-foreground mb-1.5" />
                        <p className="text-xs text-foreground font-medium">HealthTech</p>
                        <p className="text-[10px] text-muted-foreground">Remote monitoring</p>
                      </button>
                    </div>
                  </div>
                )}

                {/* Message list */}
                {displayMessages.map((msg) => (
                  <ChatMessageBubble
                    key={msg.id}
                    message={msg}
                    onSectionVisible={handleSectionVisible}
                  />
                ))}

                {/* Typing indicator */}
                {isLoading && !isGeneratingReport && <TypingIndicator />}

                {/* Report loading skeleton */}
                {isGeneratingReport && (
                  <div className="py-4">
                    <ReportLoadingSkeleton phase={LOADING_PHASES[loadingPhase] ?? 'Processing...'} />
                  </div>
                )}

                {/* Error message */}
                {error && (
                  <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-destructive/10 border border-destructive/30 text-sm">
                    <RiAlertLine className="w-4 h-4 text-destructive flex-shrink-0" />
                    <span className="text-destructive flex-1">{error}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setError(null)}
                      className="flex-shrink-0 border-destructive/30 text-destructive hover:bg-destructive/10"
                    >
                      <RiRefreshLine className="w-3 h-3 mr-1" />
                      Dismiss
                    </Button>
                  </div>
                )}

                <div ref={chatEndRef} />
              </div>
            </ScrollArea>

            {/* ─── Input Bar ──────────────────────────────────────── */}
            <div className="flex-shrink-0 border-t border-border bg-card/80 backdrop-blur-sm p-4">
              <div className="max-w-3xl mx-auto">
                <div className="flex items-center gap-3">
                  <div className="flex-1 relative">
                    <Input
                      ref={inputRef}
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Describe your market research question..."
                      disabled={isLoading}
                      className="w-full bg-input border-border text-foreground placeholder:text-muted-foreground pr-12 h-12 text-sm rounded-xl focus-visible:ring-accent"
                    />
                    <button
                      onClick={() => handleSend(inputValue)}
                      disabled={isLoading || !inputValue.trim()}
                      className={cn(
                        'absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg transition-all duration-200',
                        inputValue.trim() && !isLoading
                          ? 'bg-accent text-accent-foreground hover:bg-accent/80'
                          : 'bg-muted text-muted-foreground cursor-not-allowed'
                      )}
                    >
                      <RiSendPlaneFill className="w-4 h-4" />
                    </button>
                  </div>
                  {exchangeCount >= 2 && !hasReport && !isLoading && (
                    <Button
                      onClick={handleGenerateReport}
                      className="bg-accent text-accent-foreground hover:bg-accent/80 h-12 px-5 rounded-xl font-medium text-sm whitespace-nowrap ring-2 ring-accent/30 transition-all duration-200 hover:ring-accent/50"
                    >
                      <RiFileTextLine className="w-4 h-4 mr-2" />
                      Generate Report
                    </Button>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground mt-2 text-center">
                  {exchangeCount < 2 && !hasReport
                    ? 'Provide details about your startup or market to get started'
                    : hasReport
                      ? 'Report generated. Start a new research or ask follow-up questions.'
                      : 'Ready to generate your report. Click "Generate Report" when you are satisfied with the inputs.'}
                </p>
              </div>
            </div>
          </main>

          {/* ─── TOC Panel (appears when report exists) ───────────── */}
          {displayHasReport && (
            <TocPanel
              activeSection={activeReportSection}
              onSectionClick={handleSectionClick}
            />
          )}
        </div>

        {/* ─── Download FAB ───────────────────────────────────────── */}
        {displayHasReport && (() => {
          const reportMsg = displayMessages.find((m) => m.isReport && m.pdfUrl)
          const pdfUrl = reportMsg?.pdfUrl
          if (!pdfUrl || pdfUrl === '#') return null
          return (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="fixed bottom-24 right-6 z-40 flex items-center gap-2 px-5 py-3 rounded-full bg-accent text-accent-foreground shadow-xl ring-4 ring-accent/20 hover:ring-accent/40 transition-all duration-300 hover:scale-105 hover:shadow-2xl"
            >
              <RiFileDownloadLine className="w-5 h-5" />
              <span className="text-sm font-medium">Download PDF</span>
            </a>
          )
        })()}
      </div>
    </ErrorBoundary>
  )
}

// ─── Helper ─────────────────────────────────────────────────────────────────────

function extractIndustry(message: string): string {
  const industries: Record<string, string[]> = {
    'FinTech': ['fintech', 'payment', 'banking', 'financial', 'lending', 'insurance'],
    'HealthTech': ['health', 'medical', 'clinical', 'patient', 'pharma', 'biotech', 'diagnostics'],
    'EdTech': ['education', 'learning', 'edtech', 'tutoring', 'school'],
    'AI/ML': ['artificial intelligence', 'machine learning', 'ai-powered', 'ai ', 'llm', 'deep learning'],
    'SaaS': ['saas', 'software as a service', 'b2b software', 'cloud platform'],
    'DevTools': ['developer', 'devops', 'code', 'engineering', 'ci/cd', 'devtools'],
    'E-Commerce': ['ecommerce', 'e-commerce', 'retail', 'marketplace', 'shopping'],
    'CleanTech': ['clean', 'energy', 'solar', 'ev ', 'electric vehicle', 'sustainability', 'climate'],
    'Cybersecurity': ['security', 'cyber', 'vulnerability', 'threat', 'compliance'],
    'Logistics': ['logistics', 'supply chain', 'shipping', 'warehouse', 'delivery'],
  }

  const lowerMsg = message.toLowerCase()
  for (const [industry, keywords] of Object.entries(industries)) {
    for (const keyword of keywords) {
      if (lowerMsg.includes(keyword)) return industry
    }
  }
  return 'Technology'
}
