export type NotificationItem = {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  sendTime: string | number | Date;
  unRead?: boolean;
  fullBody: string;
};

export const notificationsData: NotificationItem[] = [];
