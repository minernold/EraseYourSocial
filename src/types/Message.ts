export default interface Message {
  _id: string;
  fromId: string;
  fromUsername: string;
  toId: string;
  toUsername: string;
  text: string;
  date: Date;
}
