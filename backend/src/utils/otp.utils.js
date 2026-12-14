
import crypto from "node:crypto";
import bcrypt from "bcrypt";

const generateOTP = () => {
    return crypto.randomInt(100000, 1000000).toString();
};

const hashOTP = async (otp) => {
    return await bcrypt.hash(otp, 12);
};

const verifyOTP = async (otp, otpHash) => {
    return await bcrypt.compare(otp, otpHash);
};

export { generateOTP, hashOTP, verifyOTP };
