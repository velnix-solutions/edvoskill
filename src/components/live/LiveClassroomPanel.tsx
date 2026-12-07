import React, { useState } from 'react';
import { computePeopleTabLabel } from '../../data/liveClassroomData';
import {
  LiveClassroomChatMessage,
  LiveClassroomParticipant,
  LiveClassroomQaItem,
  LiveClassroomResourceFile,
  LiveClassroomTab,
} from '../../types/edvoskill';

interface LiveClassroomPanelProps {
  activeTab: LiveClassroomTab;
  onChangeTab: (tab: LiveClassroomTab) => void;
  participants: LiveClassroomParticipant[];
  messages: LiveClassroomChatMessage[];
  onSendMessage: (text: string) => void;
  qaItems: LiveClassroomQaItem[];
  onSubmitQuestion: (question: string) => void;
  files: LiveClassroomResourceFile[];
  onDownloadFile: (file: LiveClassroomResourceFile) => void;
  downloadedFileIds: string[];
}

export const LiveClassroomPanel: React.FC<LiveClassroomPanelProps> = ({
  activeTab,
  onChangeTab,
  participants,
  messages,
  onSendMessage,
  qaItems,
  onSubmitQuestion,
  files,
  onDownloadFile,
  downloadedFileIds,
}) => {
  const [chatDraft, setChatDraft] = useState('');
  const [qaDraft, setQaDraft] = useState('');

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setChatDraft('');
  };

  const handleSendQa = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = qaDraft.trim();
    if (!trimmed) return;
    onSubmitQuestion(trimmed);
    setQaDraft('');
  };

  const tabs: { id: LiveClassroomTab; label: string }[] = [
    { id: 'chat', label: 'Chat' },
    { id: 'people', label: computePeopleTabLabel(participants) },
    { id: 'qa', label: 'Q&A' },
    { id: 'files', label: 'Files' },
  ];

  return (
    <aside
      id="lc-side-panel"
      aria-label="Classroom interaction panel"
      className="w-full lg:w-96 bg-surface border-t lg:border-t-0 lg:border-l border-outline flex flex-col shrink-0"
    >
      {/* Panel Tabs */}
      <div role="tablist" aria-label="Classroom tools" className="grid grid-cols-4 border-b border-outline bg-surface-card">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`lc-tab-${tab.id}`}
              aria-selected={active}
              aria-controls={`lc-panel-${tab.id}`}
              onClick={() => onChangeTab(tab.id)}
              className={`py-3 border-b-2 font-label text-label-md transition-colors cursor-pointer whitespace-nowrap px-1 ${
                active
                  ? 'border-primary text-on-surface'
                  : 'border-transparent text-on-surface-muted hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Chat Tab */}
      {activeTab === 'chat' && (
        <div
          id="lc-panel-chat"
          role="tabpanel"
          aria-labelledby="lc-tab-chat"
          className="flex-1 flex flex-col justify-between p-4 gap-4"
        >
          <div id="chat-messages" className="flex flex-col gap-3 max-h-[420px] overflow-y-auto pr-0.5">
            {messages.map((msg) => {
              const isInstructor = msg.senderRole === 'instructor';
              const isSelf = msg.senderRole === 'self';
              return (
                <div
                  key={msg.id}
                  className={`p-3 rounded-md border flex flex-col gap-1 ${
                    isInstructor
                      ? 'bg-primary-container/50 border-primary/50'
                      : 'bg-surface-card border-outline-subtle'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-label text-label-md ${
                        isInstructor
                          ? 'text-on-primary-container'
                          : isSelf
                          ? 'text-highlight'
                          : 'text-secondary'
                      }`}
                    >
                      {msg.sender}
                    </span>
                    <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                      {msg.timeLabel}
                    </span>
                  </div>
                  <p
                    className={`font-body text-body-sm ${
                      isInstructor ? 'text-on-surface' : 'text-on-surface-muted'
                    }`}
                  >
                    {msg.text}
                  </p>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleSendChat} className="flex items-center gap-2 pt-2 border-t border-outline-subtle">
            <label htmlFor="lc-chat-input" className="sr-only">
              Send a classroom message
            </label>
            <input
              id="lc-chat-input"
              type="text"
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              placeholder="Send a message to class..."
              className="flex-1 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary font-body text-body-sm"
            />
            <button
              id="lc-chat-send"
              type="submit"
              aria-label="Send message"
              className="w-9 h-9 rounded-md bg-primary hover:bg-highlight text-on-primary hover:text-on-highlight flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                send
              </span>
            </button>
          </form>
        </div>
      )}

      {/* People Tab */}
      {activeTab === 'people' && (
        <div
          id="lc-panel-people"
          role="tabpanel"
          aria-labelledby="lc-tab-people"
          className="p-4 flex flex-col gap-2.5"
        >
          {participants.map((person) => (
            <div
              key={person.id}
              className="p-3 rounded-md bg-surface-card border border-outline-subtle flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-7 h-7 rounded-full font-label text-label-sm flex items-center justify-center shrink-0 ${
                    person.role === 'instructor'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : person.isSelf
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-elevated text-on-surface'
                  }`}
                >
                  {person.initials}
                </span>
                <span
                  className={`truncate ${
                    person.role === 'instructor'
                      ? 'font-label text-label-lg text-on-surface'
                      : person.isSelf
                      ? 'font-body text-body-sm text-on-surface'
                      : 'font-body text-body-sm text-on-surface-muted'
                  }`}
                >
                  {person.isSelf ? `${person.name} (You)` : person.name}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {person.handRaised && (
                  <span
                    id={person.isSelf ? 'people-hand-badge' : undefined}
                    className="px-2 py-0.5 rounded-full bg-warning text-on-warning font-label text-label-md"
                  >
                    Hand Raised
                  </span>
                )}
                {person.role === 'instructor' ? (
                  <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md">
                    Instructor
                  </span>
                ) : (
                  <span className="font-label text-label-md text-on-surface-muted">Student</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Q&A Tab */}
      {activeTab === 'qa' && (
        <div
          id="lc-panel-qa"
          role="tabpanel"
          aria-labelledby="lc-tab-qa"
          className="flex-1 flex flex-col justify-between p-4 gap-4"
        >
          <div className="flex flex-col gap-3 max-h-[420px] overflow-y-auto">
            {qaItems.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-md bg-surface-card border border-outline-subtle flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-md text-on-surface">{item.author}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full font-label text-label-md ${
                      item.status === 'Answered'
                        ? 'bg-success text-on-success'
                        : 'bg-primary-container text-on-primary-container'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-muted">{item.question}</p>
                {item.answer && (
                  <p className="font-body text-body-sm text-secondary border-t border-outline-subtle pt-2">
                    {item.answer}
                  </p>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={handleSendQa} className="flex items-center gap-2 pt-2 border-t border-outline-subtle">
            <label htmlFor="lc-qa-input" className="sr-only">
              Ask a Q&amp;A question
            </label>
            <input
              id="lc-qa-input"
              type="text"
              value={qaDraft}
              onChange={(e) => setQaDraft(e.target.value)}
              placeholder="Ask the instructor a question..."
              className="flex-1 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:outline-none font-body text-body-sm"
            />
            <button
              type="submit"
              className="px-3 py-2 rounded-md bg-primary hover:bg-highlight text-on-primary hover:text-on-highlight font-label text-label-md shrink-0 cursor-pointer"
            >
              Ask
            </button>
          </form>
        </div>
      )}

      {/* Files Tab */}
      {activeTab === 'files' && (
        <div
          id="lc-panel-files"
          role="tabpanel"
          aria-labelledby="lc-tab-files"
          className="p-4 flex flex-col gap-3"
        >
          {files.map((file) => {
            const downloaded = downloadedFileIds.includes(file.id);
            return (
              <div
                key={file.id}
                className="p-3.5 rounded-md bg-surface-card border border-outline-subtle flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-label text-label-md text-on-surface truncate">{file.name}</p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {file.metaLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDownloadFile(file)}
                  className={`px-3 py-1 rounded-md font-label text-label-md shrink-0 transition-colors cursor-pointer whitespace-nowrap ${
                    downloaded
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight'
                  }`}
                >
                  {downloaded ? 'Downloaded' : 'Download'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
};
