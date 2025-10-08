import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { MessageSquare, Send, Pin, Users, LogOut, User, Loader2 } from 'lucide-react';

interface Message {
  id: string;
  room_id: string;
  user_id: string;
  display_name: string;
  content: string;
  is_pinned: boolean;
  created_at: string;
}

interface Room {
  id: string;
  name: string;
  description: string;
  unread_count?: number;
}

const CHAT_ROOMS: Room[] = [
  { id: 'general', name: 'General', description: 'General discussions' },
  { id: 'doubts', name: 'Doubts', description: 'Ask your academic doubts' },
  { id: 'notes', name: 'Notes Exchange', description: 'Share and request notes' },
  { id: 'placement', name: 'Placement Prep', description: 'Career and placement discussions' },
  { id: 'hangout', name: 'Hangout', description: 'Casual conversations' },
  { id: 'ask-seniors', name: 'Ask Seniors', description: 'Get help from seniors' },
];

interface ChatPageProps {
  onNavigateProfile: () => void;
}

export function ChatPage({ onNavigateProfile }: ChatPageProps) {
  const { profile, signOut } = useAuth();
  const [selectedRoom, setSelectedRoom] = useState<Room>(CHAT_ROOMS[0]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadMessages();
    subscribeToMessages();
  }, [selectedRoom.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadMessages = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('room_id', selectedRoom.id)
        .order('created_at', { ascending: true });

      if (!error && data) {
        setMessages(data);
      }
    } catch (err) {
      console.error('Error loading messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const subscribeToMessages = () => {
    const channel = supabase
      .channel(`room:${selectedRoom.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${selectedRoom.id}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${selectedRoom.id}`,
        },
        (payload) => {
          setMessages((prev) =>
            prev.map((msg) => (msg.id === payload.new.id ? (payload.new as Message) : msg))
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !profile) return;

    setSending(true);
    try {
      const { error } = await supabase.from('messages').insert({
        room_id: selectedRoom.id,
        user_id: profile.id,
        display_name: profile.display_name,
        content: newMessage.trim(),
        is_pinned: false,
      });

      if (!error) {
        setNewMessage('');
      }
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  };

  const togglePin = async (messageId: string, currentPinState: boolean) => {
    try {
      await supabase
        .from('messages')
        .update({ is_pinned: !currentPinState })
        .eq('id', messageId);
    } catch (err) {
      console.error('Error toggling pin:', err);
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const pinnedMessages = messages.filter((msg) => msg.is_pinned);
  const regularMessages = messages.filter((msg) => !msg.is_pinned);

  return (
    <div className="flex h-screen bg-gray-50">
      <div className="w-72 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200 bg-blue-600">
          <div className="flex items-center space-x-2 text-white mb-2">
            <MessageSquare className="w-6 h-6" />
            <h1 className="text-xl font-bold">SRM Connect</h1>
          </div>
          <p className="text-blue-100 text-sm">{profile?.display_name}</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-2">
            {CHAT_ROOMS.map((room) => (
              <button
                key={room.id}
                onClick={() => setSelectedRoom(room)}
                className={`w-full text-left p-3 rounded-lg mb-1 transition-colors ${
                  selectedRoom.id === room.id
                    ? 'bg-blue-50 text-blue-700'
                    : 'hover:bg-gray-50 text-gray-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Users className="w-4 h-4" />
                    <span className="font-medium">{room.name}</span>
                  </div>
                  {room.unread_count && room.unread_count > 0 && (
                    <span className="bg-blue-600 text-white text-xs px-2 py-1 rounded-full">
                      {room.unread_count}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-1 ml-6">{room.description}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 space-y-2">
          <button
            onClick={onNavigateProfile}
            className="w-full flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 text-gray-700 transition-colors"
          >
            <User className="w-5 h-5" />
            <span>Profile</span>
          </button>
          <button
            onClick={signOut}
            className="w-full flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 text-red-600 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="bg-white border-b border-gray-200 p-4">
          <h2 className="text-xl font-bold text-gray-900">{selectedRoom.name}</h2>
          <p className="text-sm text-gray-500">{selectedRoom.description}</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
          ) : (
            <>
              {selectedRoom.id === 'ask-seniors' && pinnedMessages.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-3">
                  <div className="flex items-center space-x-2 text-amber-700 font-semibold mb-2">
                    <Pin className="w-4 h-4" />
                    <span>Pinned Messages</span>
                  </div>
                  {pinnedMessages.map((message) => (
                    <div key={message.id} className="bg-white rounded-lg p-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="font-semibold text-gray-900 text-sm">
                              {message.display_name}
                            </span>
                            <span className="text-xs text-gray-500">
                              {formatTime(message.created_at)}
                            </span>
                          </div>
                          <p className="text-gray-700 text-sm">{message.content}</p>
                        </div>
                        <button
                          onClick={() => togglePin(message.id, message.is_pinned)}
                          className="text-amber-600 hover:text-amber-700 ml-2"
                        >
                          <Pin className="w-4 h-4 fill-current" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {regularMessages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.user_id === profile?.id ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-md rounded-lg p-3 ${
                      message.user_id === profile?.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-gray-200 text-gray-900'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`font-semibold text-sm ${
                          message.user_id === profile?.id ? 'text-blue-100' : 'text-gray-700'
                        }`}
                      >
                        {message.display_name}
                      </span>
                      {selectedRoom.id === 'ask-seniors' && message.user_id !== profile?.id && (
                        <button
                          onClick={() => togglePin(message.id, message.is_pinned)}
                          className="ml-2 hover:opacity-75"
                        >
                          <Pin className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <p className="text-sm break-words">{message.content}</p>
                    <span
                      className={`text-xs mt-1 block ${
                        message.user_id === profile?.id ? 'text-blue-100' : 'text-gray-500'
                      }`}
                    >
                      {formatTime(message.created_at)}
                    </span>
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        <div className="bg-white border-t border-gray-200 p-4">
          <form onSubmit={sendMessage} className="flex space-x-2">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={sending}
            />
            <button
              type="submit"
              disabled={!newMessage.trim() || sending}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {sending ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  <span>Send</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
