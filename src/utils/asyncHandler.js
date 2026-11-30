const asyncHandler = (fn)=>{
    return (req,res,next)=>{
        Promise.resolve(fn(req,res,next)).catch((err)=>next(err));
    }
}

export {asyncHandler}





// const asyncHandler=()=>{};
// const asyncHandler=(function)=>{()=>{}};
// const asyncHandler=()=>()=>{};




// const asyncHandler=(fn)=>async (res,req,next)=>{
//     try {
//         await fn(res,req,next);
//     } 
//     catch (error) {
//         res.status(err.code || 500).json({
//             success:false,
//             message:err.message
//         })
//     }
// };