import fs from "fs";
import path from "path";

export class CloudinaryService {
  private static get config() {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret || cloudName === "MY_CLOUD_NAME") {
      return null;
    }
    return { cloudName, apiKey, apiSecret };
  }

  /**
   * Uploads an image (either raw base64 or file buffer) and returns the URL.
   */
  static async uploadImage(base64OrBuffer: string): Promise<string> {
    const creds = this.config;
    if (!creds) {
      console.log("Cloudinary Service: Unconfigured. Emulating mock uploads via data-URI pass.");
      if (base64OrBuffer.startsWith("data:")) {
        return base64OrBuffer;
      }
      return `data:image/png;base64,${base64OrBuffer}`;
    }

    try {
      console.log("Cloudinary Service: Uploading asset to Cloudinary account.");
      
      // Ensure the base64 string has the appropriate data-uri prefix
      let cleanBase64 = base64OrBuffer;
      if (!cleanBase64.startsWith("data:")) {
        cleanBase64 = `data:image/png;base64,${cleanBase64}`;
      }

      // Alphanumeric name without any slashes (/)
      const uniqueFilename = `fittrack_upload_${Date.now()}`;

      // Clean Standard Multipart FormData for Unsigned Cloudinary API
      const formData = new FormData();
      formData.append("file", cleanBase64);
      formData.append("upload_preset", "fittrack_preset");
      formData.append("public_id", uniqueFilename);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(creds.cloudName)}/image/upload`,
        {
          method: "POST",
          body: formData // No headers needed, browser/node auto-sets multipart boundary
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Cloudinary API returned failure status: ${response.status} - ${errorText}`);
      }

      const info = (await response.json()) as any;
      return info.secure_url || info.url || cleanBase64;
    } catch (err) {
      console.error("Cloudinary Remote upload failed, falling back to instant local data-URI representation:", err);
      if (base64OrBuffer.startsWith("data:")) {
        return base64OrBuffer;
      }
      return `data:image/png;base64,${base64OrBuffer}`;
    }
  }
}



// import fs from "fs";
// import path from "path";

// export class CloudinaryService {
//   private static get config() {
//     const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
//     const apiKey = process.env.CLOUDINARY_API_KEY;
//     const apiSecret = process.env.CLOUDINARY_API_SECRET;

//     if (!cloudName || !apiKey || !apiSecret || cloudName === "MY_CLOUD_NAME") {
//       return null;
//     }
//     return { cloudName, apiKey, apiSecret };
//   }

//   /**
//    * Uploads an image (either raw base64 or file buffer) and returns the URL.
//    */
//   static async uploadImage(base64OrBuffer: string): Promise<string> {
//     const creds = this.config;
//     if (!creds) {
//       console.log("Cloudinary Service: Unconfigured. Emulating mock uploads via data-URI pass.");
//       // If we got a raw base64 string without header, wrap it as PNG data-URI
//       if (base64OrBuffer.startsWith("data:")) {
//         return base64OrBuffer;
//       }
//       return `data:image/png;base64,${base64OrBuffer}`;
//     }
// // -----------old line//
//     // try {
//     //   console.log("Cloudinary Service: Uploading asset to Cloudinary account.");
//     //   const formData = new URLSearchParams();
//     //   // Ensure the base64 string has the appropriate data-uri prefix for Cloudinary upload api
//     //   let cleanBase64 = base64OrBuffer;
//     //   if (!cleanBase64.startsWith("data:")) {
//     //     cleanBase64 = `data:image/png;base64,${cleanBase64}`;
//     //   }

//     //   formData.append("file", cleanBase64);
//     //   formData.append("upload_preset", "fittrack_preset"); // Generic placeholder or open preset
//     //   formData.append("api_key", creds.apiKey);

//     //   const response = await fetch(
//     //     `https://api.cloudinary.com/v1_1/${encodeURIComponent(creds.cloudName)}/image/upload`,
//     //     {
//     //       method: "POST",
//     //       body: formData,
//     //       headers: {
//     //         "Content-Type": "application/x-www-form-urlencoded"
//     //       }
//     //     }
//     //   );

//     //   if (!response.ok) {
//     //     throw new Error(`Cloudinary API returned failure status: ${response.status}`);
//     //   }

//     //   const info = (await response.json()) as any;
//     //   return info.secure_url || info.url || cleanBase64;
//     // -----------------------new code 
//     try {
//       console.log("Cloudinary Service: Uploading asset to Cloudinary account.");
      
//       // Ensure the base64 string has the appropriate data-uri prefix
//       let cleanBase64 = base64OrBuffer;
//       if (!cleanBase64.startsWith("data:")) {
//         cleanBase64 = `data:image/png;base64,${cleanBase64}`;
//       }

//       // Ek ek dam clean unique ID bina kisi slash (/) ke
//       const uniqueFilename = `fittrack_upload_${Date.now()}`;

//       const payload = {
//         file: cleanBase64,
//         upload_preset: "fittrack_preset",
//         api_key: creds.apiKey,
//         public_id: uniqueFilename,       // Cloudinary ko clean naam dene ke liye
//         filename_override: uniqueFilename // Kisi bhi purane filename ko overwrite karne ke liye
//       };

//       const response = await fetch(
//         `https://api.cloudinary.com/v1_1/${encodeURIComponent(creds.cloudName)}/image/upload`,
//         {
//           method: "POST",
//           body: JSON.stringify(payload),
//           headers: {
//             "Content-Type": "application/json"
//           }
//         }
//       );

//       if (!response.ok) {
//         const errorText = await response.text();
//         throw new Error(`Cloudinary API returned failure status: ${response.status} - ${errorText}`);
//       }

//       const info = (await response.json()) as any;
//       return info.secure_url || info.url || cleanBase64;}
//        catch (err) {
//       console.error("Cloudinary Remote upload failed, falling back to instant local data-URI representation:", err);
//       if (base64OrBuffer.startsWith("data:")) {
//         return base64OrBuffer;
//       }
//       return `data:image/png;base64,${base64OrBuffer}`;
//     }



//   }
// }
