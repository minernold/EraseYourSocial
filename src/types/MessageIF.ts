export default interface Message {
  _id: string;
  fromId: string;
  toId: string;
  text: string;
  date: Date;
}
