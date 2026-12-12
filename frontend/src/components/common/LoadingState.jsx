import React from 'react';
import { Loader2 } from 'lucide-react';

const LoadingState = ({ message = 'Loading delicious content...', fullScreen = false }) => {
  const content = (
    <div className="flex flex-col items-center justify-center p-8 text-center">
      <Loader2 className="w-8 h-8 text-culinary-600 animate-spin mb-3" />
      <p className="text-sm font-medium text-slate-500">{message}</p>
    </div>
  );

  if (fullScreen) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50">{content}</div>;
  }

  return content;
};

export default LoadingState;
