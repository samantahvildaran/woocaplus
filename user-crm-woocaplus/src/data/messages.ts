export type MessageItem = {
  id: string;
  name: string;
  avatar: string;
  message: string;
  fullBody: string;
  sendTime: number;
  unRead?: boolean;
};

export const messagesData: MessageItem[] = [];
