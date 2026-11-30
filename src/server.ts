import app from "./app";
import config from "./config";
import { initdb } from "./db";


const main = async() =>{
  app.listen(config.port, ()=>{
    initdb();
    console.log(`Server is running on port ${config.port}`);
  })
}

main()