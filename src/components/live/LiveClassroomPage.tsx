import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatElapsedTimer,
  resolveLiveClassroomSession,
  shouldShowControlBar,
} from '../../data/liveClassroomData';
import { getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  AppRoute,
  LiveClassroomChatMessage,
  LiveClassroomParticipant,
  LiveClassroomQaItem,
  LiveClassroomResourceFile,
  LiveClassroomState,
  LiveClassroomTab,
  UserSession,
} from '../../types/edvoskill';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import { CourseCoverArt } from '../courses/CourseArtwork';
import { LiveClassroomPanel } from './LiveClassroomPanel';
import { LiveSlideStage } from './LiveSlideStage';

interface LiveClassroomPageProps {
  sessionId?: string;
  session: UserSession | null;
  onOpenCourseDetails: (courseId: string) => void;
  onOpenWorkspace: (courseId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

const STATE_OPTIONS: { id: LiveClassroomState; label: string }[] = [
  { id: 'active', label: 'Active Classroom' },
  { id: 'lobby', label: 'Pre-Class Lobby' },
  { id: 'waiting', label: 'Waiting' },
  { id: 'poor-connection', label: 'Poor Connection' },
  { id: 'post-class', label: 'Post-Class' },
  { id: 'access-denied', label: 'Access Denied' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const LiveClassroomPage: React.FC<LiveClassroomPageProps> = ({
  sessionId,
  session,
  onOpenCourseDetails,
  onOpenWorkspace,
  onNavigate,
}) => {
  const classroom = useMemo(() => resolveLiveClassroomSession(sessionId), [sessionId]);
  const studentName = session?.name || 'Alex Johnson';
  const studentFirstName = studentName.split(' ')[0] || 'Alex';
  const studentInitials = getInitials(studentName);

  const [classroomState, setClassroomState] = useState<LiveClassroomState>('active');
  const [activeTab, setActiveTab] = useState<LiveClassroomTab>('chat');
  const [slideIndex, setSlideIndex] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [micTested, setMicTested] = useState(false);
  const [speakerTested, setSpeakerTested] = useState(false);

  const [elapsedSeconds, setElapsedSeconds] = useState(classroom.initialElapsedSeconds);
  const [messages, setMessages] = useState<LiveClassroomChatMessage[]>(classroom.initialChat);
  const [qaItems, setQaItems] = useState<LiveClassroomQaItem[]>(classroom.initialQa);
  const [downloadedFileIds, setDownloadedFileIds] = useState<string[]>([]);
  const [announcerMsg, setAnnouncerMsg] = useState('');

  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSlideIndex(0);
    setElapsedSeconds(classroom.initialElapsedSeconds);
    setMessages(classroom.initialChat);
    setQaItems(classroom.initialQa);
    setDownloadedFileIds([]);
  }, [classroom]);

  useEffect(() => {
    if (!shouldShowControlBar(classroomState)) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [classroomState]);

  const participants: LiveClassroomParticipant[] = useMemo(() => {
    return classroom.participants.map((p) => {
      if (!p.isSelf) return p;
      return {
        ...p,
        name: studentName,
        initials: studentInitials,
        micOn,
        camOn,
        handRaised,
      };
    });
  }, [classroom.participants, studentName, studentInitials, micOn, camOn, handRaised]);

  const stripParticipants = useMemo(() => {
    const selfItem = participants.find((p) => p.isSelf);
    const peers = participants.filter((p) => !p.isSelf && p.role !== 'instructor').slice(0, 3);
    return selfItem ? [selfItem, ...peers] : peers;
  }, [participants]);

  const handleStateChange = (next: LiveClassroomState) => {
    setClassroomState(next);
    setAnnouncerMsg(`Classroom state: ${next}.`);
  };

  const handleToggleFullscreen = () => {
    const nextExpanded = !isExpanded;
    setIsExpanded(nextExpanded);
    if (
      nextExpanded &&
      stageContainerRef.current &&
      typeof stageContainerRef.current.requestFullscreen === 'function'
    ) {
      stageContainerRef.current.requestFullscreen().catch(() => {
        // Theater mode already applied cleanly in-app
      });
    } else if (!nextExpanded && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {
        // Ignore non-fullscreen exit
      });
    }
  };

  const handleSendMessage = (text: string) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    setMessages((prev) => [
      ...prev,
      {
        id: `chat-${Date.now()}`,
        sender: `${studentName} (You)`,
        senderRole: 'self',
        timeLabel: `${hh}:${mm}`,
        text,
      },
    ]);
    setAnnouncerMsg('Message sent to classroom chat.');
  };

  const handleSubmitQuestion = (question: string) => {
    setQaItems((prev) => [
      ...prev,
      {
        id: `qa-${Date.now()}`,
        author: `${studentName} (You)`,
        question,
        status: 'Open',
      },
    ]);
    setAnnouncerMsg('Question submitted to Q&A.');
  };

  const handleDownloadFile = (file: LiveClassroomResourceFile) => {
    const blob = new Blob([file.downloadContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setDownloadedFileIds((prev) => (prev.includes(file.id) ? prev : [...prev, file.id]));
    setAnnouncerMsg(`Downloaded ${file.name}.`);
  };

  const showControlBar = shouldShowControlBar(classroomState);
  const isPoorConnection = classroomState === 'poor-connection';

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-background text-on-background">
      {/* Focused Classroom Header */}
      <header className="sticky top-0 z-30 bg-surface border-b border-outline px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            aria-label="EdvoSkill Home"
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md cursor-pointer"
          >
            <AuthBrandLogo />
          </button>
          <div className="min-w-0">
            <p className="font-label text-label-md text-on-surface-muted truncate">
              {classroom.courseTitle} • {classroom.instructorName}
            </p>
            <h1 className="font-headline text-headline-sm text-on-surface truncate">
              {classroom.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {classroomState === 'post-class' ? (
            <span
              id="header-live-badge"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success text-on-success font-label text-label-md whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                check_circle
              </span>
              <span>Ended</span>
            </span>
          ) : classroomState === 'lobby' || classroomState === 'waiting' ? (
            <span
              id="header-live-badge"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                schedule
              </span>
              <span>{classroomState === 'waiting' ? 'Not Started' : 'Lobby Ready'}</span>
            </span>
          ) : (
            <span
              id="header-live-badge"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-error text-on-error font-label text-label-md tabular-nums whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                sensors
              </span>
              <span>Live • {formatElapsedTimer(elapsedSeconds)}</span>
            </span>
          )}

          <span
            id="header-conn-badge"
            className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-md whitespace-nowrap ${
              isPoorConnection
                ? 'bg-warning text-on-warning'
                : 'bg-secondary-container text-on-secondary-container'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              {isPoorConnection ? 'signal_wifi_bad' : 'signal_cellular_alt'}
            </span>
            <span>{isPoorConnection ? 'Unstable' : 'Stable'}</span>
          </span>

          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="px-3 py-1.5 rounded-md bg-surface-card border border-outline hover:border-primary text-on-surface font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
          >
            Portal
          </button>
        </div>
      </header>

      {/* Classroom State Switcher Bar */}
      <div className="bg-surface/80 border-b border-outline-subtle px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-label text-label-md text-on-surface-muted whitespace-nowrap">
          Classroom State:
        </span>
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Preview classroom states"
        >
          {STATE_OPTIONS.map((opt) => {
            const active = classroomState === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                data-lc-state={opt.id}
                aria-pressed={active}
                onClick={() => handleStateChange(opt.id)}
                className={`px-2.5 py-1 rounded-md font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div id="lc-announcer" aria-live="polite" className="sr-only">
        {announcerMsg}
      </div>

      {/* Poor Connection Warning Banner */}
      {isPoorConnection && (
        <div
          id="lc-conn-warning"
          role="alert"
          className="bg-surface-card border-b border-warning px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[20px] text-warning" aria-hidden="true">
              signal_wifi_bad
            </span>
            <p className="font-body text-body-sm text-on-surface">
              Unstable network detected. Video quality may adjust automatically to preserve audio.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleStateChange('active')}
            className="px-3 py-1 rounded-md bg-surface-elevated border border-outline hover:border-primary font-label text-label-md text-on-surface cursor-pointer whitespace-nowrap"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Pre-Class Lobby & Waiting View */}
      {(classroomState === 'lobby' || classroomState === 'waiting') && (
        <main
          id="lc-lobby-view"
          className="flex-1 p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto w-full flex flex-col justify-center gap-6"
        >
          <section className="rounded-lg bg-surface-card border border-outline p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
            <div className="md:col-span-7 flex flex-col gap-4">
              <span
                id="lobby-status-chip"
                className={`self-start px-3 py-1 rounded-full font-label text-label-md ${
                  classroomState === 'waiting'
                    ? 'bg-warning text-on-warning'
                    : 'bg-secondary-container text-on-secondary-container'
                }`}
              >
                {classroomState === 'waiting' ? 'Waiting for Host' : 'Session Open'}
              </span>
              <h2 className="font-headline text-headline-lg-mobile sm:text-headline-md text-on-surface">
                Your Classroom Is Ready
              </h2>
              <p id="lobby-desc" className="font-body text-body-sm text-on-surface-muted text-pretty">
                Join {classroom.instructorName} for a live walkthrough of 1NF, 2NF, and 3NF schema
                normalization with Q&amp;A.
              </p>

              {classroomState === 'waiting' && (
                <div
                  id="waiting-notice"
                  className="p-3.5 rounded-md bg-surface-elevated border border-warning/60 flex items-start gap-2.5"
                >
                  <span
                    className="material-symbols-outlined text-[18px] text-warning shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    schedule
                  </span>
                  <p className="font-body text-body-sm text-on-surface">
                    Your class hasn&apos;t started yet. You can join when the instructor opens the
                    session.
                  </p>
                </div>
              )}

              {/* Device Check Controls (off by default) */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  aria-pressed={micTested}
                  onClick={() => {
                    setMicTested((prev) => !prev);
                    setAnnouncerMsg(
                      !micTested ? 'Microphone check passed.' : 'Microphone test stopped.'
                    );
                  }}
                  className={`px-3 py-2 rounded-md border font-label text-label-md inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                    micTested
                      ? 'bg-secondary-container border-secondary text-on-secondary-container'
                      : 'bg-surface-elevated border-outline hover:border-primary text-on-surface'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[16px] text-secondary"
                    aria-hidden="true"
                  >
                    {micTested ? 'mic' : 'mic_off'}
                  </span>
                  <span>{micTested ? 'Microphone Ready' : 'Test Microphone'}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={speakerTested}
                  onClick={() => {
                    setSpeakerTested((prev) => !prev);
                    setAnnouncerMsg(
                      !speakerTested ? 'Speaker output check passed.' : 'Speaker test stopped.'
                    );
                  }}
                  className={`px-3 py-2 rounded-md border font-label text-label-md inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                    speakerTested
                      ? 'bg-secondary-container border-secondary text-on-secondary-container'
                      : 'bg-surface-elevated border-outline hover:border-primary text-on-surface'
                  }`}
                >
                  <span
                    className="material-symbols-outlined text-[16px] text-secondary"
                    aria-hidden="true"
                  >
                    volume_up
                  </span>
                  <span>{speakerTested ? 'Speakers Ready' : 'Test Speakers'}</span>
                </button>
              </div>

              <div className="pt-2">
                <button
                  id="join-live-btn"
                  type="button"
                  disabled={classroomState === 'waiting'}
                  onClick={() => handleStateChange('active')}
                  className="px-5 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight disabled:opacity-50 disabled:cursor-not-allowed font-label text-label-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Join Live Class
                </button>
              </div>
            </div>

            <div className="md:col-span-5 flex flex-col gap-3">
              <div className="w-full h-44 rounded-md border border-outline overflow-hidden">
                <CourseCoverArt
                  title={classroom.title}
                  category={classroom.category}
                  tone={classroom.tone}
                  compact
                  hideOverlay
                />
              </div>
              <div className="p-3.5 rounded-md bg-surface-elevated border border-outline-subtle flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-secondary-container border border-secondary/50 text-on-secondary-container font-label text-label-lg flex items-center justify-center shrink-0">
                  {classroom.instructorInitials}
                </div>
                <div className="min-w-0">
                  <p className="font-label text-label-lg text-on-surface truncate">
                    {classroom.instructorName}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {classroom.scheduledLabel}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* Access Denied View */}
      {classroomState === 'access-denied' && (
        <main
          id="lc-denied-view"
          className="flex-1 p-6 max-w-xl mx-auto w-full flex flex-col items-center justify-center text-center gap-4"
        >
          <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
            block
          </span>
          <h2 className="font-headline text-headline-md text-on-surface">Session Unavailable</h2>
          <p className="font-body text-body-sm text-on-surface-muted">
            You do not have permission to join this classroom, or the session has been cancelled.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="px-5 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg transition-colors cursor-pointer"
          >
            Return to {getPortalBreadcrumbLabel(session?.role)}
          </button>
        </main>
      )}

      {/* Post-Class View */}
      {classroomState === 'post-class' && (
        <main
          id="lc-post-view"
          className="flex-1 p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto w-full flex flex-col justify-center gap-6"
        >
          <section className="rounded-lg bg-surface-card border border-outline p-6 sm:p-8 flex flex-col gap-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-success text-on-success flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                  check_circle
                </span>
              </div>
              <div>
                <h2 className="font-headline text-headline-md text-on-surface">
                  Live Class Completed
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  {classroom.title} • {classroom.instructorName}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-md bg-surface-elevated border border-outline-subtle">
              <div>
                <p className="font-label text-label-md text-on-surface-muted">Session Date</p>
                <p className="font-label text-label-lg text-on-surface tabular-nums">
                  {classroom.postClassDate}
                </p>
              </div>
              <div>
                <p className="font-label text-label-md text-on-surface-muted">Duration</p>
                <p className="font-label text-label-lg text-on-surface tabular-nums">
                  {classroom.postClassDuration}
                </p>
              </div>
              <div>
                <p className="font-label text-label-md text-on-surface-muted">Recording</p>
                <p className="font-label text-label-lg text-secondary">Available</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onOpenWorkspace(classroom.courseId)}
                className="px-4 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg transition-colors cursor-pointer"
              >
                Watch Recording
              </button>
              <button
                type="button"
                onClick={() => onOpenCourseDetails(classroom.courseId)}
                className="px-4 py-2.5 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface font-label text-label-lg transition-colors cursor-pointer"
              >
                Return to Course
              </button>
            </div>
          </section>
        </main>
      )}

      {/* Active Classroom Workspace */}
      {showControlBar && (
        <div
          id="lc-active-view"
          className={`flex-1 flex flex-col ${isExpanded ? '' : 'lg:flex-row'} pb-20`}
        >
          {/* Main Video & Presentation Stage */}
          <main ref={stageContainerRef} className="flex-1 min-w-0 p-4 sm:p-6 flex flex-col gap-4">
            <LiveSlideStage
              instructorName={classroom.instructorName}
              instructorInitials={classroom.instructorInitials}
              deckFilename={classroom.deckFilename}
              slides={classroom.slides}
              slideIndex={slideIndex}
              isExpanded={isExpanded}
              poorConnection={isPoorConnection}
              onPrevSlide={() => setSlideIndex((idx) => Math.max(0, idx - 1))}
              onNextSlide={() =>
                setSlideIndex((idx) => Math.min(classroom.slides.length - 1, idx + 1))
              }
              onToggleExpand={handleToggleFullscreen}
            />

            {/* Participant Video Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              {stripParticipants.map((participant) => {
                const avatarClass =
                  participant.isSelf
                    ? 'bg-primary text-on-primary'
                    : participant.avatarTone === 'secondary'
                    ? 'bg-secondary-container text-on-secondary-container'
                    : participant.avatarTone === 'primary'
                    ? 'bg-primary-container text-on-primary-container'
                    : 'bg-surface-elevated text-on-surface';

                return (
                  <div
                    key={participant.id}
                    className={`p-3 rounded-md bg-surface-card border flex items-center justify-between gap-2 ${
                      participant.handRaised
                        ? 'border-warning'
                        : participant.camOn
                        ? 'border-secondary/60'
                        : 'border-outline'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-full font-label text-label-md flex items-center justify-center shrink-0 ${avatarClass}`}
                      >
                        {participant.initials}
                      </span>
                      <span className="font-label text-label-md text-on-surface truncate">
                        {participant.isSelf ? `${studentFirstName} (You)` : participant.name}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {participant.camOn && (
                        <span
                          className="material-symbols-outlined text-[15px] text-secondary"
                          aria-label="Camera on"
                        >
                          videocam
                        </span>
                      )}
                      {participant.handRaised && (
                        <span
                          className="material-symbols-outlined text-[15px] text-warning"
                          aria-label="Hand raised"
                        >
                          front_hand
                        </span>
                      )}
                      <span
                        id={participant.isSelf ? 'self-mic-badge' : undefined}
                        className={`material-symbols-outlined text-[16px] ${
                          participant.micOn
                            ? 'text-secondary'
                            : participant.isSelf
                            ? 'text-error'
                            : 'text-on-surface-muted'
                        }`}
                        aria-hidden="true"
                      >
                        {participant.micOn ? 'mic' : 'mic_off'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </main>

          {/* Right Interaction Panel */}
          <LiveClassroomPanel
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            participants={participants}
            messages={messages}
            onSendMessage={handleSendMessage}
            qaItems={qaItems}
            onSubmitQuestion={handleSubmitQuestion}
            files={classroom.files}
            onDownloadFile={handleDownloadFile}
            downloadedFileIds={downloadedFileIds}
          />
        </div>
      )}

      {/* Fixed Bottom Classroom Control Bar */}
      {showControlBar && (
        <footer
          id="lc-control-bar"
          className="fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-outline px-4 py-3 flex flex-wrap items-center justify-center gap-2 sm:gap-3"
        >
          <button
            id="ctrl-mic-btn"
            type="button"
            aria-pressed={micOn}
            onClick={() => {
              setMicOn((prev) => !prev);
              setAnnouncerMsg(!micOn ? 'Microphone unmuted.' : 'Microphone muted.');
            }}
            className="px-3.5 py-2 rounded-md bg-surface-card border border-outline hover:border-primary text-on-surface font-label text-label-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span
              id="ctrl-mic-icon"
              className={`material-symbols-outlined text-[18px] ${
                micOn ? 'text-secondary' : 'text-error'
              }`}
              aria-hidden="true"
            >
              {micOn ? 'mic' : 'mic_off'}
            </span>
            <span id="ctrl-mic-label">{micOn ? 'Mic On' : 'Mic Off'}</span>
          </button>

          <button
            id="ctrl-cam-btn"
            type="button"
            aria-pressed={camOn}
            onClick={() => {
              setCamOn((prev) => !prev);
              setAnnouncerMsg(!camOn ? 'Camera turned on.' : 'Camera turned off.');
            }}
            className="px-3.5 py-2 rounded-md bg-surface-card border border-outline hover:border-primary text-on-surface font-label text-label-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span
              id="ctrl-cam-icon"
              className={`material-symbols-outlined text-[18px] ${
                camOn ? 'text-secondary' : 'text-error'
              }`}
              aria-hidden="true"
            >
              {camOn ? 'videocam' : 'videocam_off'}
            </span>
            <span id="ctrl-cam-label">{camOn ? 'Cam On' : 'Cam Off'}</span>
          </button>

          <button
            id="ctrl-hand-btn"
            type="button"
            aria-pressed={handRaised}
            onClick={() => {
              setHandRaised((prev) => !prev);
              setAnnouncerMsg(!handRaised ? 'Hand raised.' : 'Hand lowered.');
            }}
            className={`px-3.5 py-2 rounded-md bg-surface-card border font-label text-label-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              handRaised ? 'border-warning text-warning' : 'border-outline hover:border-warning text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              front_hand
            </span>
            <span id="ctrl-hand-label">{handRaised ? 'Lower Hand' : 'Raise Hand'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleStateChange('post-class')}
            className="px-4 py-2 rounded-md bg-error text-on-error hover:opacity-90 font-label text-label-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              call_end
            </span>
            <span>Leave Classroom</span>
          </button>
        </footer>
      )}
    </div>
  );
};
