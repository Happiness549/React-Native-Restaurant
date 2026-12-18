
import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { generateToken } from "../config/jwt.js";

export const registerUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { name, surname, email, password, phone } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof surname !== "string" ||
      !surname.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password ||
      typeof phone !== "string" ||
      !phone.trim()
    ) {
      res.status(400).json({
        message: "Please provide all required fields",
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      res.status(409).json({
        message: "User with this email already exists",
      });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      surname: surname.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone.trim(),
      role: "customer",
      addresses: [],
    });

    const token = generateToken(user._id.toString(), user.role);

    res.status(201).json({
      message: "Registration successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        surname: user.surname,
        email: user.email,
        phone: user.phone,
        addresses: user.addresses,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);

    res.status(500).json({
      message: "Something went wrong during registration",
    });
  }
};

export const loginUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      res.status(400).json({
        message: "Please provide your email and password",
      });
      return;
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!user) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      res.status(401).json({
        message: "Invalid email or password",
      });
      return;
    }

    const token = generateToken(user._id.toString(), user.role);

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        surname: user.surname,
        email: user.email,
        phone: user.phone,
        addresses: user.addresses,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      message: "Something went wrong during login",
    });
  }
};

export const getCurrentUser = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const user = await User.findById(req.user?.userId);

    if (!user) {
      res.status(404).json({
        message: "User not found",
      });
      return;
    }

    res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        surname: user.surname,
        email: user.email,
        phone: user.phone,
        addresses: user.addresses,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Get current user error:", error);

    res.status(500).json({
      message: "Something went wrong while fetching your profile",
    });
  }
};

export const updateProfile = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({
        message: "Authentication required",
      });
      return;
    }

    const user = await User.findById(userId);

    if (!user) {
      res.status(404).json({
        message: "User not found",
      });
      return;
    }

    const { name, surname, email, phone, addresses } = req.body;

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        res.status(400).json({ message: "Invalid name" });
        return;
      }
      user.name = name.trim();
    }

    if (surname !== undefined) {
      if (typeof surname !== "string" || !surname.trim()) {
        res.status(400).json({ message: "Invalid surname" });
        return;
      }
      user.surname = surname.trim();
    }

    if (email !== undefined) {
      if (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ) {
        res.status(400).json({ message: "Please provide a valid email" });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: userId },
      });

      if (existingUser) {
        res.status(409).json({
          message: "This email is already in use",
        });
        return;
      }

      user.email = normalizedEmail;
    }

    if (phone !== undefined) {
      if (typeof phone !== "string" || !phone.trim()) {
        res.status(400).json({ message: "Invalid phone number" });
        return;
      }
      user.phone = phone.trim();
    }

    if (addresses !== undefined) {
      if (!Array.isArray(addresses)) {
        res.status(400).json({
          message: "Addresses must be provided as an array",
        });
        return;
      }

      const hasMultipleDefaults =
        addresses.filter((address: any) => address?.isDefault === true).length > 1;

      if (hasMultipleDefaults) {
        res.status(400).json({
          message: "Only one address can be the default address",
        });
        return;
      }

      for (const address of addresses) {
        if (
          !address ||
          typeof address.label !== "string" ||
          !address.label.trim() ||
          typeof address.street !== "string" ||
          !address.street.trim() ||
          typeof address.suburb !== "string" ||
          !address.suburb.trim() ||
          typeof address.city !== "string" ||
          !address.city.trim() ||
          typeof address.postalCode !== "string" ||
          !address.postalCode.trim() ||
          (address.isDefault !== undefined &&
            typeof address.isDefault !== "boolean")
        ) {
          res.status(400).json({
            message: "Please provide valid address details",
          });
          return;
        }
      }

      user.addresses = addresses.map((address: any) => ({
        label: address.label.trim(),
        street: address.street.trim(),
        suburb: address.suburb.trim(),
        city: address.city.trim(),
        postalCode: address.postalCode.trim(),
        isDefault: address.isDefault ?? false,
      })) as typeof user.addresses;
    }

    await user.save();

    res.status(200).json({
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        surname: user.surname,
        email: user.email,
        phone: user.phone,
        addresses: user.addresses,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);

    if ((error as { code?: number }).code === 11000) {
      res.status(409).json({
        message: "This email is already in use",
      });
      return;
    }

    res.status(500).json({
      message: "Something went wrong while updating your profile",
    });
  }
};

