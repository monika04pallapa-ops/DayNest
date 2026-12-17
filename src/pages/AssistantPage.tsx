import React from 'react';
import { ChatWorkspace } from '../components/ChatWorkspace';
import { useAuth } from '../context/AuthContext';

export function AssistantPage() {
  const { user } = useAuth();
  const firstName = user?.full_name?.split(' ')[0] || 'Friend';

  return (
    <div className="space-y-5 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold">Daynest AI Assistant</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Hi {firstName}! Ask programming questions (Python, C, HTML/CSS, JS, AI/ML/DL), plan study sessions, or organize your daily priorities.
        </p>
      </div>

      <ChatWorkspace
        assistantType="general"
        title="Daynest AI Assistant"
        subtitle="Personal tutor, schedule planner, and DayNest productivity guide."
        starterPrompts={[
          'Explain Python decorators in simple language with an example',
          'Suggest how I should prioritize my pending DayNest tasks today',
          'Help me plan a 45-minute study session for Data Structures & Algorithms',
          'Explain the difference between Machine Learning and Deep Learning',
        ]}
      />
    </div>
  );
}
