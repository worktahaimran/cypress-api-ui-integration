export interface AuthResponse {
  token: string;
}

export interface ContactPayload {
  name: string;
  email: string;
  phone: string;
  subject: string;
  description: string;
}

export interface Room {
  roomid: number;
  roomName: string;
  type: 'Single' | 'Double' | 'Twin' | 'Family' | 'Suite';
  accessible: boolean;
  image: string;
  description: string;
  features: string[];
  roomPrice: number;
}

export interface RoomsApiResponse {
  rooms: Room[];
}

export interface Message {
  id?: number;
  name: string;
  email: string;
  phone: string;
  subject: string;
  description: string;
  read?: boolean;
}

export interface MessagesApiResponse {
  messages: Message[];
}
