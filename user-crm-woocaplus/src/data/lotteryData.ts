export type Lottery = {
  id: string;
  createdAt: string;

  participantsCount: number;
  prizesCount: number;
  winners: Array<{ name: string; phone: string; prizeIndex: number }>;
  auditHash?: string;
};

export const initialLotteries: Lottery[] = [];
