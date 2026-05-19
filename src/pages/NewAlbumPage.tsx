import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const NewAlbumPage: React.FC = () => {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [shareWithFriends, setShareWithFriends] = useState(false);

  return (
    <div className="min-h-screen bg-[#121212]">
      <div className="sticky top-0 bg-[#121212] z-10 p-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-800 rounded-full transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-xl font-bold">新建专辑</h1>
          <button
            className="text-red-500 font-medium hover:text-red-400 transition-colors"
            onClick={() => navigate(-1)}
          >
            确定
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="bg-gray-800/50 rounded-xl p-4">
          <div className="mb-4">
            <label className="block text-lg font-medium mb-2">
              标题<span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="为你的专辑添加一个标题"
              className="w-full bg-transparent text-white placeholder-gray-500 outline-none text-lg"
            />
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4">
          <div>
            <label className="block text-lg font-medium mb-2">简介</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="简单介绍一下你的专辑吧"
              className="w-full bg-transparent text-white placeholder-gray-500 outline-none text-lg"
            />
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium mb-1">公开我的专辑</h3>
              <p className="text-gray-400 text-sm">关闭后，他人将无法查看你的专辑内容</p>
            </div>
            <button
              onClick={() => setIsPublic(!isPublic)}
              className={`relative w-14 h-8 rounded-full transition-colors ${
                isPublic ? 'bg-red-500' : 'bg-gray-600'
              }`}
            >
              <div
                className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full transition-transform ${
                  isPublic ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="bg-gray-800/50 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-medium mb-1">和好友共享专辑</h3>
              <p className="text-gray-400 text-sm">开启后，你可以邀请好友编辑专辑内容</p>
            </div>
            <button
              onClick={() => setShareWithFriends(!shareWithFriends)}
              className={`relative w-14 h-8 rounded-full transition-colors ${
                shareWithFriends ? 'bg-red-500' : 'bg-gray-600'
              }`}
            >
              <div
                className={`absolute top-1 left-1 w-6 h-6 bg-white rounded-full transition-transform ${
                  shareWithFriends ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NewAlbumPage;
