import Notification from "../models/Notification.js";
import User from "../models/User.js";

export async function notifyUser(
  recipient,
  title,
  message,
  type,
  link = "/"
) {
  try {
    return await Notification.create({
      recipient,
      title,
      message,
      type,
      link
    });
  } catch (error) {
    console.error(
      "Notification error:",
      error.message
    );
  }
}

export async function notifyAdmins(
  title,
  message,
  type,
  link = "/"
) {
  try {
    const admins = await User.find({
      role: "admin",
      isActive: { $ne: false }
    }).select("_id").lean();

    if (!admins.length) return;

    await Notification.insertMany(
      admins.map(admin => ({
        recipient: admin._id,
        title,
        message,
        type,
        link
      }))
    );
  } catch (error) {
    console.error(
      "Admin notification error:",
      error.message
    );
  }
}