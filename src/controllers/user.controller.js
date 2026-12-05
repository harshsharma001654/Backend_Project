import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { User } from "../models/user.models.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";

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

export {registerUser}