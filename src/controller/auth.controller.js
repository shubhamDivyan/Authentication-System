import userModel from "../model/User.model.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import config from "../config/config.js";
import sessionModel from "../model/session.model.js";

//Register Controller
export async function register(req, res) {
  try {
    const { username, email, password } = req.body;

    // 🔍 Validate input
    if (!username || !email || !password) {
      return res.status(400).json({
        msg: "All fields are required",
      });
    }

    // 🔍 Check if user already exists
    const existingUser = await userModel.findOne({
      $or: [{ username }, { email }],
    });

    if (existingUser) {
      return res.status(409).json({
        msg: "User already exists",
      });
    }

    // 🔐 Hash password
    const hashedPassword = crypto
      .createHash("sha256")
      .update(password)
      .digest("hex");

    // 👤 Create user
    const user = await userModel.create({
      username,
      email,
      password: hashedPassword,
    });

     const refreshToken = jwt.sign(
      { id: user.id },
      config.JWT_SECRET,
      { expiresIn: "7d" }
    );
    
    const refreshTokenHash=crypto.createHash("sha256").update(refreshToken).digest("hex");
    //Session 

    const session=await sessionModel.create({
      user:user.id,
      refreshTokenHash,
      ip:req.ip,
      userAgent:req.headers["user-agent"]
    })

    // 🔑 Generate tokens
    const accessToken = jwt.sign(
      { 
        id: user.id,
        sessionId:session.id
      },
      config.JWT_SECRET,
      { expiresIn: "15m" }
    );

   
    // 🍪 Set refresh token in cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: false,        // 🔥 set true in production (HTTPS)
      sameSite: "lax",      // safer for dev
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // ✅ Send response
    return res.status(201).json({
      msg: "User registered successfully",
      user: {
        username: user.username,
        email: user.email,
      },
      accessToken,
    });

  } catch (error) {
    console.error("Register Error:", error);
    return res.status(500).json({
      msg: "Internal server error",
    });
  }
}

//Login Controller

export async function login(req,res){

  const {email,password}=req.body;

  const user=await userModel.findOne({email});

  if(!user){
   return res.status(401).json({
      msg:"Invalid Email or password"
    })
  }

  const hashPassword=crypto.createHash("sha256").update(password).digest("hex");

 const isValidPassword=hashPassword===user.password;

 if(!isValidPassword){
  return res.status(401).json({
    msg:"Invalid Password"
  })
 }

 const refreshToken=jwt.sign({
  id:user.id
 },
 config.JWT_SECRET,
 {
  expiresIn:"7d"
 }

)
  const refreshTokenHash=crypto.createHash("sha256").update(refreshToken).digest("hex");

  const session=await sessionModel.create({
    user:user.id,
    refreshTokenHash,
    ip:req.ip,
    userAgent:req.headers["user-agent"]
  })

  const accessToken=jwt.sign({
    id:user.id,
    sessionId:session.id
  },
      config.JWT_SECRET,

      {
        expiresIn:"15m"
      }
    )

  res.cookie("refreshToken",refreshToken,{
    httpOnly:true,
    secure:true,
    sameSite:"strict",
    maxAge:7*24*60*60*1000
  })

  res.status(200).json({
    msg:"logged successfully",
    user:{
      username:user.username,
      email:user.email
    },
    accessToken,
  })
}

export async function getMe(req,res){

  const token=req.headers.authorization?.split(" ")[1];

  if(!token){
    return res.status(401).json({
      msg:"token not found"
    })
  }

  const decoded=jwt.verify(token,config.JWT_SECRET);
  // console.log(decoded)

  const user=await userModel.findById(decoded.id);

  res.status(200).json({
    message:"User successfull",
    user:{
      username:user.username,
      email: user.email
    }
  })

}

export async function refreshToken(req, res) {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({
      msg: "Refresh Token not found"
    });
  }

  let decoded;
  let session;

  try {
    decoded = jwt.verify(refreshToken, config.JWT_SECRET);

    const refreshTokenHash = crypto
      .createHash("sha256")
      .update(refreshToken)
      .digest("hex");

    session = await sessionModel.findOne({
      refreshTokenHash,
      revoked: false
    });

    if (!session) {
      return res.status(401).json({
        msg: "Invalid Refresh Token"
      });
    }

  } catch (err) {
    return res.status(403).json({
      msg: "Invalid refresh token"
    });
  }

  const accessToken = jwt.sign(
    { 
      id: decoded.id,
      sessionId: session.id
    },
    config.JWT_SECRET,
    { expiresIn: "15m" }
  );

  const newRefreshToken = jwt.sign(
    { id: decoded.id },
    config.JWT_SECRET,
    { expiresIn: "7d" }
  );

  const newRefreshTokenHash = crypto
    .createHash("sha256")
    .update(newRefreshToken)
    .digest("hex");

  session.refreshTokenHash = newRefreshTokenHash;
  await session.save();

  res.cookie("refreshToken", newRefreshToken, {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  return res.status(200).json({
    msg: "Token refreshed successfully",
    accessToken
  });
}
export async function logout(req, res) {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(400).json({ msg: "Refresh Token Not Found" });
  }

  // const refreshTokenHash = crypto
  //   .createHash("sha256")
  //   .update(refreshToken)
  //   .digest("hex");

  console.log("TOKEN FROM COOKIE:", refreshToken);

const refreshTokenHash = crypto
  .createHash("sha256")
  .update(refreshToken)
  .digest("hex");

console.log("HASH FROM REQUEST:", refreshTokenHash);
  const session = await sessionModel.findOne({
    refreshTokenHash,
    revoked: false
  });

  if (!session) {
    return res.status(400).json({ msg: "Invalid Refresh Token" });
  }

  session.revoked = true;
  await session.save();

  res.clearCookie("refreshToken");

  return res.status(200).json({
    msg: "Logout Successful"
  });
}

export async function logoutAll(req,res){
  const refreshToken=req.cookies.refreshToken;


  if(!refreshToken){
    return res.status(400).json({
      message:"Refresh Token not found"
    })
  }

  const decode=jwt.verify(refreshToken,config.JWT_SECRET);

  await sessionModel.updateMany({
    user:decode.id,
    revoked:false
  },{
    revoked:true
  })

  res.clearCookie("refreshToken");

  res.status(200).json({
    msg:"Logout from all devices"
  })
}