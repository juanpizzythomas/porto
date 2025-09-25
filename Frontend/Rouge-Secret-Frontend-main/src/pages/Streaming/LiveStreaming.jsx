import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { streamingIntegration } from '../../utils/apiIntegration';
import { websocketAPI } from '../../utils/api';
import { Loading, Button, Input, Card } from '../../layouts/common';
import './LiveStreaming.css';

const LiveStreaming = () => {
  const { user } = useAuth();
  const [streams, setStreams] = useState([]);
  const [selectedStream, setSelectedStream] = useState(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [loading, setLoading] = useState(true);
  const [streamMessages, setStreamMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [wsConnection, setWsConnection] = useState(null);
  const [showCreateStream, setShowCreateStream] = useState(false);
  const [newStreamData, setNewStreamData] = useState({
    title: '',
    description: '',
    is_private: false,
    category: 'general'
  });
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Fetch streams on component mount
  useEffect(() => {
    fetchStreams();
  }, []);

  // Fetch all streams
  const fetchStreams = async () => {
    try {
      setLoading(true);
      const response = await streamingIntegration.getStreams();
      if (response) {
        setStreams(response);
      }
    } catch (error) {
      console.error('Error fetching streams:', error);
    } finally {
      setLoading(false);
    }
  };

  // Create new stream
  const handleCreateStream = async () => {
    try {
      const response = await streamingIntegration.createStream(newStreamData);
      if (response) {
        setStreams(prev => [...prev, response]);
        setShowCreateStream(false);
        setNewStreamData({ title: '', description: '', is_private: false, category: 'general' });
        // Start streaming
        startStreaming(response);
      }
    } catch (error) {
      console.error('Error creating stream:', error);
    }
  };

  // Start streaming
  const startStreaming = async (streamData) => {
    try {
      // Get user media
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }

      streamRef.current = mediaStream;
      setIsStreaming(true);
      setSelectedStream(streamData);

      // Create WebSocket connection for streaming
      createStreamingWebSocket(streamData.id);

    } catch (error) {
      console.error('Error starting stream:', error);
    }
  };

  // End stream
  const handleEndStream = async () => {
    try {
      if (selectedStream) {
        await streamingIntegration.endStream(selectedStream.id);
      }

      // Stop media stream
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }

      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }

      // Close WebSocket connection
      if (wsConnection) {
        wsConnection.close();
        setWsConnection(null);
      }

      setIsStreaming(false);
      setSelectedStream(null);
      setStreamMessages([]);

      // Refresh streams list
      fetchStreams();

    } catch (error) {
      console.error('Error ending stream:', error);
    }
  };

  // Join stream
  const handleJoinStream = async (stream) => {
    try {
      await streamingIntegration.startWatching(stream.id);
      setSelectedStream(stream);
      
      // Create WebSocket connection for watching
      createStreamingWebSocket(stream.id);

    } catch (error) {
      console.error('Error joining stream:', error);
    }
  };

  // Leave stream
  const handleLeaveStream = async () => {
    try {
      if (selectedStream) {
        await streamingIntegration.stopWatching(selectedStream.id);
      }

      // Close WebSocket connection
      if (wsConnection) {
        wsConnection.close();
        setWsConnection(null);
      }

      setSelectedStream(null);
      setStreamMessages([]);

    } catch (error) {
      console.error('Error leaving stream:', error);
    }
  };

  // Create WebSocket connection for streaming
  const createStreamingWebSocket = (streamId) => {
    if (wsConnection) {
      wsConnection.close();
    }

    const wsUrl = `${websocketAPI.streaming}?stream=${streamId}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('Streaming WebSocket connection opened');
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'message') {
        setStreamMessages(prev => [...prev, data.message]);
      } else if (data.type === 'viewer_count') {
        // Update viewer count
        setSelectedStream(prev => ({ ...prev, viewer_count: data.count }));
      } else if (data.type === 'gift') {
        // Handle gift
        console.log('Gift received:', data.gift);
      }
    };

    ws.onerror = (error) => {
      console.error('Streaming WebSocket error:', error);
    };

    ws.onclose = () => {
      console.log('Streaming WebSocket connection closed');
    };

    setWsConnection(ws);
  };

  // Send stream message
  const handleSendStreamMessage = async () => {
    if (!newMessage.trim() || !selectedStream) return;

    try {
      const response = await streamingIntegration.sendStreamMessage(selectedStream.id, newMessage);
      if (response) {
        setStreamMessages(prev => [...prev, response]);
        setNewMessage('');
      }
    } catch (error) {
      console.error('Error sending stream message:', error);
    }
  };

  // Send gift
  const handleSendGift = async (giftData) => {
    if (!selectedStream) return;

    try {
      await streamingIntegration.sendStreamGift(selectedStream.id, giftData);
    } catch (error) {
      console.error('Error sending gift:', error);
    }
  };

  // Follow streamer
  const handleFollowStreamer = async (streamerId) => {
    try {
      await streamingIntegration.followStreamer(streamerId);
      // Update streams to show follow status
      fetchStreams();
    } catch (error) {
      console.error('Error following streamer:', error);
    }
  };

  // Handle key press for sending message
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendStreamMessage();
    }
  };

  if (loading) {
    return (
      <div className="streaming-container">
        <Loading />
      </div>
    );
  }

  return (
    <div className="streaming-container">
      {/* Streams List */}
      <div className="streams-sidebar">
        <div className="sidebar-header">
          <h3>Live Streams</h3>
          <Button
            variant="primary"
            size="small"
            onClick={() => setShowCreateStream(true)}
          >
            Start Stream
          </Button>
        </div>

        <div className="streams-list">
          {streams.map((stream) => (
            <Card key={stream.id} className="stream-card">
              <div className="stream-info">
                <h4>{stream.title}</h4>
                <p>{stream.description}</p>
                <div className="stream-meta">
                  <span>👤 {stream.streamer?.username}</span>
                  <span>👁️ {stream.viewer_count || 0}</span>
                  {stream.is_live && <span className="live-badge">LIVE</span>}
                </div>
              </div>
              <div className="stream-actions">
                {stream.is_live ? (
                  <Button
                    variant="primary"
                    size="small"
                    onClick={() => handleJoinStream(stream)}
                  >
                    Watch
                  </Button>
                ) : (
                  <span>Offline</span>
                )}
                <Button
                  variant="outline"
                  size="small"
                  onClick={() => handleFollowStreamer(stream.streamer?.id)}
                >
                  Follow
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Streaming Area */}
      <div className="streaming-main">
        {selectedStream ? (
          <>
            {/* Stream Header */}
            <div className="stream-header">
              <div className="stream-info">
                <h3>{selectedStream.title}</h3>
                <p>{selectedStream.description}</p>
                <div className="stream-stats">
                  <span>👤 {selectedStream.streamer?.username}</span>
                  <span>👁️ {selectedStream.viewer_count || 0} viewers</span>
                  {selectedStream.is_live && <span className="live-badge">LIVE</span>}
                </div>
              </div>
              <div className="stream-actions">
                {isStreaming ? (
                  <Button
                    variant="danger"
                    onClick={handleEndStream}
                  >
                    End Stream
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={handleLeaveStream}
                  >
                    Leave Stream
                  </Button>
                )}
              </div>
            </div>

            {/* Video Area */}
            <div className="video-container">
              {isStreaming ? (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="stream-video"
                />
              ) : (
                <div className="video-placeholder">
                  <p>Stream video will appear here</p>
                </div>
              )}
            </div>

            {/* Chat Area */}
            <div className="stream-chat">
              <div className="chat-messages">
                {streamMessages.map((message) => (
                  <div key={message.id} className="chat-message">
                    <span className="message-author">{message.user?.username}:</span>
                    <span className="message-text">{message.content}</span>
                  </div>
                ))}
              </div>
              <div className="chat-input">
                <Input
                  type="text"
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                />
                <Button
                  variant="primary"
                  onClick={handleSendStreamMessage}
                  disabled={!newMessage.trim()}
                >
                  Send
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="no-stream-selected">
            <p>Select a stream to start watching or create your own stream</p>
          </div>
        )}
      </div>

      {/* Create Stream Modal */}
      {showCreateStream && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Start New Stream</h3>
            <Input
              type="text"
              placeholder="Stream Title"
              value={newStreamData.title}
              onChange={(e) => setNewStreamData(prev => ({ ...prev, title: e.target.value }))}
            />
            <Input
              type="text"
              placeholder="Description"
              value={newStreamData.description}
              onChange={(e) => setNewStreamData(prev => ({ ...prev, description: e.target.value }))}
            />
            <select
              value={newStreamData.category}
              onChange={(e) => setNewStreamData(prev => ({ ...prev, category: e.target.value }))}
            >
              <option value="general">General</option>
              <option value="gaming">Gaming</option>
              <option value="music">Music</option>
              <option value="education">Education</option>
              <option value="entertainment">Entertainment</option>
            </select>
            <label>
              <input
                type="checkbox"
                checked={newStreamData.is_private}
                onChange={(e) => setNewStreamData(prev => ({ ...prev, is_private: e.target.checked }))}
              />
              Private Stream
            </label>
            <div className="modal-actions">
              <Button
                variant="outline"
                onClick={() => setShowCreateStream(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleCreateStream}
                disabled={!newStreamData.title.trim()}
              >
                Start Streaming
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveStreaming; 