import express from "express";
import mongoose from "mongoose";

import User from "../models/User.js";
import Message from "../models/Message.js";

import { protect } from "../middleware/auth.js";
import {
  notifyUser
} from "../services/notificationService.js";

const router = express.Router();

router.use(protect);

async function getContact(req, id) {
  if (!mongoose.isValidObjectId(id)) {
    return null;
  }

  return User.findOne({
    _id: id,
    role: req.user.role === "admin"
      ? "student"
      : "admin"
  }).select("fullName role");
}

// Available contacts

router.get("/contacts", async (req, res) => {
  try {
    const contacts = await User.find({
      isActive: { $ne: false },
      role: req.user.role === "admin"
        ? "student"
        : "admin"
    })
      .select("fullName role")
      .sort({ fullName: 1 })
      .lean();

    const unread = await Message.aggregate([
      {
        $match: {
          recipient: req.user._id,
          read: false
        }
      },
      {
        $group: {
          _id: "$sender",
          count: { $sum: 1 }
        }
      }
    ]);

    const counts = new Map(
      unread.map(item => [
        String(item._id),
        item.count
      ])
    );

    res.json(
      contacts.map(contact => ({
        id: contact._id,
        fullName: contact.fullName,
        role: contact.role,
        unread: counts.get(
          String(contact._id)
        ) || 0
      }))
    );

  } catch (error) {
    res.status(500).json({
      message: "Cannot load contacts"
    });
  }
});

// Total unread messages

router.get("/unread", async (req, res) => {
  try {
    const count = await Message.countDocuments({
      recipient: req.user._id,
      read: false
    });

    res.json({ count });

  } catch (error) {
    res.status(500).json({
      message: "Cannot load unread messages"
    });
  }
});

// Conversation history

router.get("/:contactId", async (req, res) => {
  try {
    const contact = await getContact(
      req,
      req.params.contactId
    );

    if (!contact) {
      return res.status(404).json({
        message: "Contact not found"
      });
    }

    const me = req.user._id;

    const messages = await Message.find({
      $or: [
        {
          sender: me,
          recipient: contact._id
        },
        {
          sender: contact._id,
          recipient: me
        }
      ]
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(200)
      .lean();

    res.json(
      messages.reverse().map(message => ({
        ...message,
        mine: String(message.sender) === String(me)
      }))
    );

  } catch (error) {
    res.status(500).json({
      message: "Cannot load conversation"
    });
  }
});

// Mark conversation as read

router.patch("/:contactId/read", async (req, res) => {
  try {
    const contact = await getContact(
      req,
      req.params.contactId
    );

    if (!contact) {
      return res.status(404).json({
        message: "Contact not found"
      });
    }

    await Message.updateMany(
      {
        sender: contact._id,
        recipient: req.user._id,
        read: false
      },
      {
        $set: { read: true }
      }
    );

    res.json({ success: true });

  } catch (error) {
    res.status(500).json({
      message: "Cannot update messages"
    });
  }
});

// Send message

router.post("/", async (req, res) => {
  try {
    const { recipient, text } = req.body;

    if (
      typeof text !== "string" ||
      !text.trim() ||
      text.trim().length > 2000
    ) {
      return res.status(400).json({
        message: "Enter a valid message"
      });
    }

    const contact = await getContact(
      req,
      recipient
    );

    if (contact) {
      const activeContact = await User.exists({
        _id: contact._id,
        isActive: { $ne: false }
      });

      if (!activeContact) {
        return res.status(403).json({
          message: "This contact is inactive"
        });
      }
    }

    if (!contact) {
      return res.status(404).json({
        message: "Contact not found"
      });
    }

    const message = await Message.create({
      sender: req.user._id,
      recipient: contact._id,
      text: text.trim()
    });

    await notifyUser(
      contact._id,
      "New message",
      `You have a new message from ${req.user.fullName}.`,
      "message",
      "/messages"
    );

    res.status(201).json({
      ...message.toObject(),
      mine: true
    });

  } catch (error) {
    res.status(500).json({
      message: "Cannot send message"
    });
  }
});

export default router;