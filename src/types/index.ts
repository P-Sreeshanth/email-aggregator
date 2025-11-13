export interface Email {
  messageId: string;
  from: string;
  to: string[];
  cc?: string[];
  subject: string;
  body: string;
  textBody?: string;
  htmlBody?: string;
  folder: string;
  accountId: string;
  receivedDate: Date;
  aiCategory?: EmailCategory;
  raw?: string;
}

export enum EmailCategory {
  INTERESTED = 'Interested',
  MEETING_BOOKED = 'Meeting Booked',
  NOT_INTERESTED = 'Not Interested',
  SPAM = 'Spam',
  OUT_OF_OFFICE = 'Out of Office',
  UNCATEGORIZED = 'Uncategorized'
}

export interface ImapConfig {
  id: string;
  user: string;
  password: string;
  host: string;
  port: number;
  tls: boolean;
}

export interface SearchQuery {
  query?: string;
  account?: string;
  folder?: string;
  category?: EmailCategory;
  from?: number;
  size?: number;
}

export interface SuggestedReply {
  emailId: string;
  suggestedReply: string;
  confidence: number;
  context: string[];
}
