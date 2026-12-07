import React, { useMemo, useRef, useState } from 'react';
import {
  AI_COURSE_CONTEXTS,
  INITIAL_AI_CONVERSATIONS,
  deriveConversationTitle,
  filterConversations,
  formatMessagePlainText,
  parseAiReplyToBlocks,
} from '../../data/aiAssistantData';
import {
  INITIAL_DASHBOARD_COURSES,
  RECOMMENDED_DASHBOARD_COURSES,
} from '../../data/dashboardData';
import { formatRoleLabel, getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  AiAssistantConversation,
  AiChatMessage,
  AppRoute,
  DashboardNavId,
  RecommendedCourse,
  UserSession,
} from '../../types/edvoskill';
import { DashboardHeader } from '../dashboard/DashboardHeader';
import { SupportModal } from '../dashboard/DashboardModals';
import { DashboardSidebar } from '../dashboard/DashboardSidebar';
import { AiChatWorkspace } from './AiChatWorkspace';
import { ConversationSidebar } from './ConversationSidebar';
import { CourseContextPanel } from './CourseContextPanel';

interface AiAssistantPageProps {
  session: UserSession | null;
  authToken: string | null;
  initialCourseId?: string;
  onOpenCourseDetails: (courseId: string) => void;
  onOpenWorkspace: (courseId: string) => void;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'AJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const AiAssistantPage: React.FC<AiAssistantPageProps> = ({
  session,
  authToken,
  initialCourseId,
  onOpenCourseDetails,
  onOpenWorkspace,
  onNavigate,
  onSignOut,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [mobileContextOpen, setMobileContextOpen] = useState(false);

  const [unreadCount, setUnreadCount] = useState(2);
  const [notifOpen, setNotifOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);

  const resolvedInitialCourseId =
    initialCourseId && AI_COURSE_CONTEXTS.some((c) => c.courseId === initialCourseId)
      ? initialCourseId
      : INITIAL_AI_CONVERSATIONS[0].courseId;

  const matchingInitialConv =
    INITIAL_AI_CONVERSATIONS.find((c) => c.courseId === resolvedInitialCourseId) ||
    INITIAL_AI_CONVERSATIONS[0];

  const [conversations, setConversations] = useState<AiAssistantConversation[]>(INITIAL_AI_CONVERSATIONS);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    matchingInitialConv.id
  );
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(resolvedInitialCourseId);

  const [composerValue, setComposerValue] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [serviceError, setServiceError] = useState<string | null>(null);
  const [lastPendingSubmission, setLastPendingSubmission] = useState<{
    conversationId: string;
    promptText: string;
    history: { role: 'student' | 'assistant'; text: string }[];
  } | null>(null);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  const userName = session?.name || 'Alex Johnson';
  const userEmail = session?.email || 'alex.johnson@student.edu';
  const userRoleLabel = formatRoleLabel(session?.role);
  const userInitials = getInitials(userName);

  const filteredConversations = useMemo(
    () => filterConversations(conversations, searchQuery),
    [conversations, searchQuery]
  );

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) || null,
    [conversations, activeConversationId]
  );

  const selectedCourse = useMemo(
    () => AI_COURSE_CONTEXTS.find((c) => c.courseId === selectedCourseId) || null,
    [selectedCourseId]
  );

  const handleSelectNav = (navId: DashboardNavId) => {
    if (navId === 'ai-assistant') return;
    if (navId === 'discover') {
      onNavigate('/courses');
      return;
    }
    if (navId === 'assignments') {
      onNavigate('/assignments');
      return;
    }
    if (navId === 'quizzes') {
      onNavigate('/assessment');
      return;
    }
    if (navId === 'progress') {
      onNavigate('/progress');
      return;
    }
    if (navId === 'live-classes') {
      onNavigate('/live-classroom');
      return;
    }
    if (navId === 'certificates') {
      onNavigate('/certificates');
      return;
    }
    onNavigate('/dashboard');
  };

  const handleSelectConversation = (conversationId: string) => {
    setActiveConversationId(conversationId);
    setServiceError(null);
    const conv = conversations.find((c) => c.id === conversationId);
    if (conv?.courseId && AI_COURSE_CONTEXTS.some((ctx) => ctx.courseId === conv.courseId)) {
      setSelectedCourseId(conv.courseId);
    }
  };

  const handleDeleteConversation = (conversationId: string) => {
    const remaining = conversations.filter((c) => c.id !== conversationId);
    setConversations(remaining);
    if (activeConversationId === conversationId) {
      setActiveConversationId(remaining[0]?.id || null);
      setServiceError(null);
    }
    setAnnouncement('Conversation removed.');
  };

  const handleNewChat = () => {
    setActiveConversationId(null);
    setServiceError(null);
    setAnnouncement('Started a new AI study chat.');
    setTimeout(() => composerRef.current?.focus(), 0);
  };

  const handleSelectPrompt = (promptText: string) => {
    setComposerValue(promptText);
    setAnnouncement('Prompt inserted into message composer.');
    setTimeout(() => composerRef.current?.focus(), 0);
  };

  const submitPromptToServer = async (
    targetConversationId: string,
    promptText: string,
    historyTurns: { role: 'student' | 'assistant'; text: string }[]
  ) => {
    setIsThinking(true);
    setServiceError(null);
    setLastPendingSubmission({
      conversationId: targetConversationId,
      promptText,
      history: historyTurns,
    });

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await fetch('/api/ai-assistant/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: promptText,
          history: historyTurns,
          courseContext: selectedCourse
            ? {
                courseId: selectedCourse.courseId,
                courseTitle: selectedCourse.courseTitle,
                module: selectedCourse.module,
                lesson: selectedCourse.lesson,
                sectionRef: selectedCourse.sectionRef,
              }
            : null,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        replyText?: string;
        error?: string;
        sourceReference?: { courseId: string; courseTitle: string; sectionDetail: string };
      };

      if (!res.ok || !payload.replyText) {
        setServiceError(
          payload.error ||
            'We could not reach the AI service or your connection was interrupted. Your conversation history is preserved.'
        );
        setAnnouncement('AI assistant is currently unavailable.');
        return;
      }

      const aiMsg: AiChatMessage = {
        id: `msg-ai-${Date.now()}`,
        role: 'assistant',
        timestampLabel: 'Just now',
        blocks: parseAiReplyToBlocks(payload.replyText),
        courseReference: payload.sourceReference,
        retrievalUnavailable: !selectedCourse,
        feedback: null,
      };

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === targetConversationId
            ? { ...conv, updatedLabel: 'Just now', messages: [...conv.messages, aiMsg] }
            : conv
        )
      );
      setLastPendingSubmission(null);
      setAnnouncement('AI Learning Assistant response received.');
    } catch {
      setServiceError(
        'We could not reach the AI service or your connection was interrupted. Your conversation history is preserved.'
      );
      setAnnouncement('AI assistant connection failed.');
    } finally {
      setIsThinking(false);
    }
  };

  const handleSendMessage = () => {
    const trimmed = composerValue.trim();
    if (!trimmed || isThinking) return;

    const studentMsg: AiChatMessage = {
      id: `msg-user-${Date.now()}`,
      role: 'student',
      text: trimmed,
      timestampLabel: 'Just now',
    };

    const existingConv = activeConversation;
    let targetConvId: string;
    let priorTurns: { role: 'student' | 'assistant'; text: string }[] = [];

    if (existingConv) {
      targetConvId = existingConv.id;
      priorTurns = existingConv.messages.slice(-8).map((m) => ({
        role: m.role,
        text: m.role === 'student' ? m.text || '' : formatMessagePlainText(m.blocks, m.text),
      }));
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === targetConvId
            ? { ...conv, updatedLabel: 'Just now', messages: [...conv.messages, studentMsg] }
            : conv
        )
      );
    } else {
      targetConvId = `conv-${Date.now()}`;
      const createdConv: AiAssistantConversation = {
        id: targetConvId,
        title: deriveConversationTitle(trimmed),
        bucket: 'Today',
        courseId: selectedCourseId,
        updatedLabel: 'Just now',
        messages: [studentMsg],
      };
      setConversations((prev) => [createdConv, ...prev]);
      setActiveConversationId(targetConvId);
    }

    setComposerValue('');
    void submitPromptToServer(targetConvId, trimmed, priorTurns);
  };

  const handleRetryLast = () => {
    if (!lastPendingSubmission || isThinking) return;
    void submitPromptToServer(
      lastPendingSubmission.conversationId,
      lastPendingSubmission.promptText,
      lastPendingSubmission.history
    );
  };

  const handleRegenerateMessage = (assistantMessageId: string) => {
    if (!activeConversation || isThinking) return;
    const msgIdx = activeConversation.messages.findIndex((m) => m.id === assistantMessageId);
    if (msgIdx <= 0) return;

    const preceding = [...activeConversation.messages.slice(0, msgIdx)]
      .reverse()
      .find((m) => m.role === 'student');
    if (!preceding?.text) return;

    const priorTurns = activeConversation.messages.slice(0, msgIdx).map((m) => ({
      role: m.role,
      text: m.role === 'student' ? m.text || '' : formatMessagePlainText(m.blocks, m.text),
    }));

    void submitPromptToServer(activeConversation.id, preceding.text, priorTurns);
  };

  const handleCopyMessage = (message: AiChatMessage) => {
    const plain = formatMessagePlainText(message.blocks, message.text);
    if (navigator.clipboard && plain) {
      navigator.clipboard.writeText(plain).catch(() => {});
    }
    setCopiedMessageId(message.id);
    setAnnouncement('AI response copied.');
    setTimeout(() => {
      setCopiedMessageId((prev) => (prev === message.id ? null : prev));
    }, 2000);
  };

  const handleFeedback = (messageId: string, feedback: 'helpful' | 'not-helpful') => {
    if (!activeConversationId) return;
    setConversations((prev) =>
      prev.map((conv) =>
        conv.id === activeConversationId
          ? {
              ...conv,
              messages: conv.messages.map((m) =>
                m.id === messageId
                  ? { ...m, feedback: m.feedback === feedback ? null : feedback }
                  : m
              ),
            }
          : conv
      )
    );
  };

  const handleOpenLesson = (courseId: string) => {
    const validLearnCourseId =
      courseId === 'full-stack-web' || courseId === 'python-data-science' || courseId === 'intro-machine-learning'
        ? courseId
        : 'full-stack-web';
    onOpenWorkspace(validLearnCourseId);
  };

  const handleSelectRecommended = (course: RecommendedCourse) => {
    onOpenCourseDetails(course.id);
  };

  return (
    <div className="min-h-screen xl:h-screen xl:overflow-hidden flex flex-col lg:flex-row overflow-x-hidden bg-background text-on-background">
      <DashboardSidebar
        activeNav="ai-assistant"
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        userName={userName}
        userRoleLabel={userRoleLabel}
        userInitials={userInitials}
        isAuthenticated={Boolean(session)}
        onSelectNav={handleSelectNav}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onOpenNotifications={() => onNavigate('/notifications')}
        onOpenHelp={() => setSupportModalOpen(true)}
        onOpenSettings={() => onNavigate('/settings')}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <div className="flex-1 min-w-0 min-h-0 flex flex-col min-h-screen xl:min-h-0 xl:h-full">
        <DashboardHeader
          pageTitle="AI Learning Assistant"
          breadcrumbLabel="AI Learning Assistant"
          parentCrumb={{ label: getPortalBreadcrumbLabel(session?.role), onClick: () => onNavigate('/dashboard') }}
          userName={userName}
          userEmail={userEmail}
          userInitials={userInitials}
          isAuthenticated={Boolean(session)}
          courses={INITIAL_DASHBOARD_COURSES}
          recommended={RECOMMENDED_DASHBOARD_COURSES}
          unreadCount={unreadCount}
          notifOpen={notifOpen}
          onToggleNotif={() => setNotifOpen((prev) => !prev)}
          onMarkAllRead={() => setUnreadCount(0)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenAiModal={handleNewChat}
          onOpenHelp={() => setSupportModalOpen(true)}
          onOpenSettings={() => onNavigate('/settings')}
          showAiShortcut={false}
          onSelectCourse={(id) => onOpenCourseDetails(id)}
          onSelectRecommended={handleSelectRecommended}
          onNavigate={onNavigate}
          onSignOut={onSignOut}
        />

        {/* Mobile / Tablet Quick Drawer Controls (< xl) */}
        <div className="xl:hidden bg-surface border-b border-outline px-4 py-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMobileHistoryOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              forum
            </span>
            <span>Chats ({conversations.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileContextOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
              menu_book
            </span>
            <span className="truncate max-w-[180px]">
              {selectedCourse ? selectedCourse.courseTitle : 'Select Context'}
            </span>
          </button>
        </div>

        {/* Three-Section AI Workspace */}
        <div className="flex-1 flex flex-col xl:flex-row min-h-0">
          <ConversationSidebar
            conversations={conversations}
            filteredConversations={filteredConversations}
            activeConversationId={activeConversationId}
            searchQuery={searchQuery}
            mobileOpen={mobileHistoryOpen}
            onSearchChange={setSearchQuery}
            onSelectConversation={handleSelectConversation}
            onDeleteConversation={handleDeleteConversation}
            onNewChat={handleNewChat}
            onCloseMobile={() => setMobileHistoryOpen(false)}
          />

          <AiChatWorkspace
            messages={activeConversation?.messages || []}
            selectedCourse={selectedCourse}
            composerValue={composerValue}
            composerRef={composerRef}
            isThinking={isThinking}
            serviceError={serviceError}
            copiedMessageId={copiedMessageId}
            announcement={announcement}
            onComposerChange={setComposerValue}
            onSelectPrompt={handleSelectPrompt}
            onSendMessage={handleSendMessage}
            onRetryLast={handleRetryLast}
            onCopyMessage={handleCopyMessage}
            onRegenerateMessage={handleRegenerateMessage}
            onFeedback={handleFeedback}
            onOpenLesson={handleOpenLesson}
          />

          <CourseContextPanel
            selectedCourse={selectedCourse}
            mobileOpen={mobileContextOpen}
            onSelectCourseId={setSelectedCourseId}
            onSelectPrompt={handleSelectPrompt}
            onOpenLesson={handleOpenLesson}
            onNavigate={onNavigate}
            onCloseMobile={() => setMobileContextOpen(false)}
          />
        </div>
      </div>

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
