import React from 'react';
import { groupConversationsByBucket } from '../../data/aiAssistantData';
import { AiAssistantConversation } from '../../types/edvoskill';

interface ConversationSidebarProps {
  conversations: AiAssistantConversation[];
  filteredConversations: AiAssistantConversation[];
  activeConversationId: string | null;
  searchQuery: string;
  mobileOpen: boolean;
  onSearchChange: (value: string) => void;
  onSelectConversation: (conversationId: string) => void;
  onDeleteConversation: (conversationId: string) => void;
  onNewChat: () => void;
  onCloseMobile: () => void;
}

export const ConversationSidebar: React.FC<ConversationSidebarProps> = ({
  conversations,
  filteredConversations,
  activeConversationId,
  searchQuery,
  mobileOpen,
  onSearchChange,
  onSelectConversation,
  onDeleteConversation,
  onNewChat,
  onCloseMobile,
}) => {
  const groups = groupConversationsByBucket(filteredConversations);
  const hasAnyConversations = conversations.length > 0;
  const hasFilteredResults = filteredConversations.length > 0;

  const panelContent = (
    <div className="p-4 flex flex-col gap-4 h-full overflow-y-auto">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-headline text-headline-sm text-on-surface">Your Conversations</h2>
        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close conversations drawer"
            className="xl:hidden inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          onNewChat();
          onCloseMobile();
        }}
        className="w-full px-4 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          add
        </span>
        <span>New Chat</span>
      </button>

      <div className="relative">
        <label htmlFor="conv-search-input" className="sr-only">
          Search conversations
        </label>
        <span
          className="material-symbols-outlined text-[16px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        >
          search
        </span>
        <input
          id="conv-search-input"
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search conversations..."
          className="w-full pl-9 pr-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus-visible:outline-none font-body text-body-sm"
        />
      </div>

      {hasAnyConversations && hasFilteredResults && (
        <div className="flex flex-col gap-4" data-testid="conversation-groups">
          {groups.map((group) => (
            <div key={group.bucket} className="flex flex-col gap-1">
              <p className="font-label text-label-md text-on-surface-muted px-2">{group.bucket}</p>
              {group.items.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <div
                    key={conv.id}
                    className={`group flex items-center gap-1 rounded-md transition-colors ${
                      isActive
                        ? 'bg-surface-elevated border border-primary/50'
                        : 'border border-transparent hover:bg-surface-card'
                    }`}
                  >
                    <button
                      type="button"
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => {
                        onSelectConversation(conv.id);
                        onCloseMobile();
                      }}
                      className="flex-1 min-w-0 px-3 py-2 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md"
                    >
                      <span
                        className={`block truncate ${
                          isActive
                            ? 'font-label text-label-md text-on-surface'
                            : 'font-body text-body-sm text-on-surface-muted group-hover:text-on-surface'
                        }`}
                      >
                        {conv.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteConversation(conv.id)}
                      aria-label={`Delete conversation ${conv.title}`}
                      className="mr-1.5 inline-flex items-center justify-center w-7 h-7 rounded-md text-on-surface-muted hover:text-error hover:bg-surface-card opacity-75 group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer shrink-0"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {hasAnyConversations && !hasFilteredResults && (
        <div className="p-4 rounded-md bg-surface-card border border-outline text-center flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-[24px] text-on-surface-muted" aria-hidden="true">
            search_off
          </span>
          <p className="font-label text-label-md text-on-surface">No matching conversations</p>
          <p className="font-body text-body-sm text-on-surface-muted">
            Try a different keyword or start a new chat.
          </p>
        </div>
      )}

      {!hasAnyConversations && (
        <div className="p-4 rounded-md bg-surface-card border border-outline text-center flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-[24px] text-highlight" aria-hidden="true">
            chat_bubble_outline
          </span>
          <p className="font-label text-label-md text-on-surface">No conversations yet</p>
          <p className="font-body text-body-sm text-on-surface-muted">
            Start a new chat to ask questions about your courses.
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        aria-label="Your conversations"
        className="hidden xl:flex w-72 min-h-0 bg-surface border-r border-outline flex-col shrink-0"
      >
        {panelContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex">
          <button
            type="button"
            aria-label="Close conversations backdrop"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-background/80 backdrop-blur-xs cursor-pointer"
          />
          <aside
            aria-label="Your conversations mobile drawer"
            className="relative z-10 w-80 max-w-[85vw] bg-surface border-r border-outline h-full flex flex-col"
          >
            {panelContent}
          </aside>
        </div>
      )}
    </>
  );
};
