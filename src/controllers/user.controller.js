import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.models.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken"
//import { TokenExpiredError } from "jsonwebtoken";




const generateAccessTokenAndRefreshToken=async (userId)=>{
    try {
        const user=await User.findById(userId);
        const accessToken=user.generateAccessToken()
        const refreshToken=user.generateRefreshToken()

        //saving refreshToken in Db
        user.refreshToken=refreshToken;
        await user.save({validateBeforeSave:false});

        return {accessToken,refreshToken};
    } 
   catch (error) {
    console.log("TOKEN ERROR:", error);

    throw new ApiError(
        500,
        error.message
    );
}
}




const registerUser=asyncHandler(async (req,res)=>{
    //get user deatails from frontend
    //validate these details
    //check if user already exist using its email,username
    //check for image,avatar
    //upload them to cloudinary,focus on avatar(as it is required)
    //create user object and create entry in DB
    //remove password and refresh token field from response
    //check if user successfully created or not
    //return response

    const {fullName,username,email,password}=req.body;


    // console.log("email:",email);
    // console.log("password",password);
    // console.log("fullname",fullName);

    if([fullName,username,email,password].some((field)=>field.trim()==="")){
        throw new ApiError(400,"All fields are required");
    }

    const existedUser=await User.findOne({
        $or:[{ email },{ username }]
    })

    if(existedUser){
        throw new ApiError(409,"user with email or username already existed")
    }

    const avatarLocalPath=req.files?.avatar?.[0]?.path; //yha .files ka access multer ne diya
    const coverImageLocalPath=req.files?.coverImage?.[0]?.path;

    if(!avatarLocalPath) throw new ApiError(400,"Avatar file is required")//for local server

    const avatar=await uploadOnCloudinary(avatarLocalPath);
    const coverImage=await uploadOnCloudinary(coverImageLocalPath);

    if(!avatar) throw new ApiError(400,"Avatar file is required")//for cloudinary


    const user=await User.create({
        fullName,
        avatar:avatar.url,
        coverImage:coverImage?.url || "",
        email,
        password,
        username:username.toLowerCase()
    })


    const createdUser=await User.findById(user._id).select("-password -refreshToken");

    if(!createdUser) throw new ApiError(500,"something went wrong while registering the user");

    return res.status(201).json(
        new ApiResponse( 200 , createdUser , "User registered successfully")
    );
})




const loginUser=asyncHandler(async (req,res)=>{
    // req body -> data
    // username or email
    // check user
    // check password
    // access and refresh Token
    // send these tokens in cookie

    const {username,email,password}=req.body;

    if(!(username || email)) throw new ApiError(400,"username or email is required");


    const user=await User.findOne({
        $or:[{email},{username}]
    })
    if(!user){
        throw new ApiError(404,"User does not exist");
    }


    const isPasswordValid=await user.isPasswordCorrect(password);
    if(!isPasswordValid){
        throw new ApiError(401,"Incorrect Password");
    }

    const {accessToken,refreshToken} = await generateAccessTokenAndRefreshToken(user._id);

    const loggesInUser=await User.findById(user._id).select("-password -refreshToken");// 'user' does not has refreshToken but 'loggedInUser' has refreshToken 

    
    const options = {
        httpOnly:true, // httpOnly: not accessible to frontend JavaScript
        secure:true // secure: sent only over HTTPS
    }

    return res
    .status(200)
    .cookie("accessToken",accessToken)
    .cookie("refreshToken",refreshToken)
    .json(
        new ApiResponse(
            200,
            {
                user:loggesInUser, accessToken,
                    refreshToken
            },
            "user logged in successfully"
        )
    )
})

const logoutUser = asyncHandler(async(req,res)=>{
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set:{
                refreshToken:undefined
            }
        },
        {
            new:true//now updated new value is sent to the client
        }
    )

    const options = {
        httpOnly:true, 
        secure:true 
    }

    return res
    .status(200)
    .clearCookie("accessToken",options)
    .clearCookie("refreshToken",options)
    .json(new ApiResponse(200,{},"user logged out"))

})

const refreshAccessToken=asyncHandler(async(req,res)=>{
    const incomingRefreshToken=req.cookies.refreshToken || req.body.refreshToken;
    if(!incomingRefreshToken){
        throw new ApiError(401,"Unauthorized Request");
    }

    try {
        const decodedToken=jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        )
    
        const user=User.findById(decodedToken?._id);
        if(!user){
            throw new ApiError(401,"invalid RefreshToken");
        }
    
        if(incomingRefreshToken !== user?.refreshToken){
            throw new ApiError(401,"Refresh Token expired")
        }
    
        const options={
            httpOnly:true,
            secure:true
        }
    
        const {accessToken,newRefreshToken}=await generateAccessTokenAndRefreshToken(user._id);
    
        return res
        .status(200)
        .cookie("accessToken",accessToken,options)
        .cookie("refreshToken",newRefreshToken,options)
        .json(
            new ApiResponse(
                200,
                {
                    accessToken,
                    refreshToken:newRefreshToken
                },
                "Access Token refreshed"
            )
        )
    } 
    catch (error) {
        throw new ApiError(401,error?.message || "invalid refresh token")
    }
})

const changeCurrentPassword=asyncHandler(async(req,res)=>{
    const {oldPassword,newPassword}=req.body

    const user=await User.findById(req.user?._id);//const user=req.user is also correct as we already fetch all details in authmiddleware

    const isPasswordCorrect=await user.isPasswordCorrect(oldPassword);

    if(!isPasswordCorrect){
        throw new ApiError(400,"Invalid password")
    }

    user.password=newPassword;
    await user.save({validateBeforeSave:false});

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {},
            "Password changed successfully"
        )
    )
})

const getCurrentUser=asyncHandler(async(req,res)=>{
    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            req.user,
            "User fetched successfully"
        ) 
    )
})

const updateAccountDetails=asyncHandler(async(req,res)=>{
    const {fullName,email} = req.body;

    if(!(fullName && email)){
        throw new ApiError(400,"required field")
    }

    // const user=req.user;
    // user.fullName=fullName;
    // user.email=email;

    // await user.save({validateBeforeSave:false});

    const user=User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                fullName, //fullName:fullName => fullName
                email
            }
        },
        {
            new:true
        }
    ).select("-password")

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            user,
            "Account details updated successfully"
        )
    )
})

const updateUserAvatar=asyncHandler(async(req,res)=>{
    const avatarLocalPath=req.file?.path;

    if(!avatarLocalPath){
        throw new ApiError(400,"Avatar file is missing")
    }

    const avatar=await uploadOnCloudinary(avatarLocalPath);

    if(!avatar.url){
        throw new ApiError(400,"Error while uploading avatar")
    }

    const user=User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                avatar:avatar.url
            }
        },
        {
            new:true
        }
    ).select("-password")

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {},
            "Avatar updated successfully"
        )
    )
})

const updateUserCoverImage=asyncHandler(async(req,res)=>{
    const coverImageLocalPath=req.file?.path;

    if(!coverImageLocalPath){
        throw new ApiError(400,"coverImage file is missing");
    }

    const coverImage=await uploadOnCloudinary(coverImageLocalPath);

    if(!coverImage.url){
        throw new ApiError(400,"Error while uploading coverImage");
    }

    const user=User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                coverImage:coverImage.url
            }
        },
        {
            new:true
        }
    ).select("-password")

    return res
    .status(200)
    .json(
        new ApiResponse(
            200,
            {},
            "CoverImage updated successfully"
        )
    )
})

export {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage
}