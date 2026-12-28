// Member 1: saves a notification. A failure here never breaks the main action
import Notification from "@/models/Notification";

export async function notify(user: unknown, text: string, link = "/") {
  try {
    await Notification.create({ user, text, link });
  } catch (error) {
    console.error(error);
  }
}
