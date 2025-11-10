const express = require('express');
const cors = require('cors');
require('dotenv').config()
const jwt = require('jsonwebtoken');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express()
const admin = require("firebase-admin");

const port = process.env.PORT || 3000;


// const serviceAccount = require("./smart-deals-firebase-admin-key.json");

const decoded = Buffer.from(process.env.FIREBASE_SERVICE_KEY, "base64").toString("utf8");
const serviceAccount = JSON.parse(decoded);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});


// console.log(process.env);


// middleware 
app.use(cors())
app.use(express.json())





// const logger = (req, res, next)=>{

//     console.log('logging Information');
//     next()

// }


const verifyFirebaseToken =async (req, res, next) =>{
    if(!req.headers.authorization){
        
        return res.status(401).send({message : "Unautharized access"})
    }

    const token = req.headers.authorization.split(' ')[1]
    if(!token){
      return res.status(401).send({message : "Unautharized access"})

    }

    try{

      const userInfo = await admin.auth().verifyIdToken(token)
      req.token_email =userInfo.email;
      console.log('=============>',userInfo.email);1
        console.log('after token validation ', userInfo);

        next()



    }catch(error){1

      return res.status(401).send({message : "Unautharized access"})




    }




}  

    /*
const verifyJWTtoken = (req, res, next)=>{
    console.log('-------------------------------------------from Middle ware', req.headers);

    const authorization = req.headers.authorization
    if(!authorization){
        return res.status(401).send({message : 'Unauthoraized Access'})
    }

    const token = authorization.split(' ')[1]
    if(!token){
        return res.status(401).send({message : 'Unauthoraized Access'})

    }

    jwt.verify(token, process.env.JWT_SECRET, (err, decoded)=>{

        if(err){
            return res.status(401).send({message : 'Unauthoraized Access'})
        }

        console.log('after---------Decoded', decoded);
        
        next()   // putting next() is important 

    })

}
    */


// const uri = "mongodb+srv://smartdbuser:8A2RYeYaDUXkBNLg@cluster0.ova35yv.mongodb.net/?appName=Cluster0";

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.ova35yv.mongodb.net/?appName=Cluster0`;



const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});


app.get('/', (req,res)=>{
    res.send('smart deals server is running...')
    
})

async function run() {
    try{

        await client.connect()
        // await client.db("admin").command({ ping: 1 });

        const db = client.db('smart_db')
        const productsCollection = db.collection('products')
        const bidasCollection = db.collection('bids')
        const usersCollection = db.collection('users')


        app.post('/getToken', (req, res) => {
            const loggedUser = req.body;
            const token = jwt.sign(loggedUser, process.env.JWT_SECRET, {expiresIn:'2h'})
            res.send({token: token})
        })



        app.post('/users', async(req, res)=>{
            const newUser = req.body;
            const email = req.body.email;
            const query= {email: email}
            const existingUser = await usersCollection.findOne(query)
            if(existingUser){
                res.send({Message:'User Already Exist'})
            }else{
                const result = await usersCollection.insertOne(newUser)
                res.send(result)

            }
        })

        // Recent Products
        app.get('/recent-products', async(req, res) =>{
           const cursor = productsCollection.find().sort({created_at : -1}).limit(6)
           const result = await cursor.toArray();
           res.send(result)
        })

        // all api here 
        //POST
        app.post('/products',verifyFirebaseToken, async(req, res ) =>{
            console.log('------------------>header in the pos "WOW" ', req.headers);
            const newProduct = req.body;
            const result = await productsCollection.insertOne(newProduct)

            res.send(result)
        })

        //DELETE
        app.delete('/products/:id', async(req, res) =>{
            const id = req.params.id;
            const query = {_id : new ObjectId(id)}
            const result = await productsCollection.deleteOne(query)
            res.send(result)
        })

        //PATCH
        app.patch('/products/:id', async (req, res )=>{
            const id = req.params.id;
            const theProduct = req.body;
            const query = {_id : new ObjectId(id)}
            const updatedInfo = {
                 $set: {
                Name: theProduct.Name,
                Price:theProduct.Price
                 }
            }
            const result =await productsCollection.updateOne(query,updatedInfo)
            res.send(result)
        })

        //GET All
        app.get('/products', async (req, res) =>{
            // const cursor = productsCollection.find(); 
            // const cursor = productsCollection.find().sort({price_min:-1});
            // const cursor = productsCollection.find().sort({price_min:-1});
            // const cursor = productsCollection.find().sort({price_min:-1}).limit(2);
            // const cursor = productsCollection.find().sort({price_min:-1}).limit(2).skip(2);
            // const cursor = productsCollection.find().sort({price_min:-1}).limit(2).skip(2);

            // const projectFields = {title:1}
            // const projectFields = {_id:0,title:1}
            // const projectFields = {title:1, price_min:1, price_max:1}
            
            console.log(req.query); //it will  print an object containing the query parameters from the URL.

            const email = req.query.email;
            const query = {}  // If not → {} (which means fetch all products)
            if(email){
                query.email=email
            }
            
            const cursor = productsCollection.find(query);
            const result =await cursor.toArray()
            res.send(result)

            
        })


        //Get One
        app.get('/products/:id', async(req, res) =>{

            const id = req.params.id;
            const query = {_id : new ObjectId(id)};
            const result = await productsCollection.findOne(query);
            res.send(result)

        })


        // bids with JWT token   
        // app.get('/bids', async(req, res) =>{
        //     // console.log('===========Headers==============', req.headers);
        //     const email = req.query.email;
        //     const query = {}
        //     if(email){
        //         query.buyer_email= email
        //     }

        //     // verify user have access to this account 
        //     if(email !==req.token_email){
                
        //         return res.status(403).send({message : 'forbidden access'})
        //     }

        //     const cursor = bidasCollection.find(query)
        //     const result = await cursor.toArray()
        //     res.send(result)
        
        // })
        
        //bids realetd api with firebase verification------------

        app.get('/bids', verifyFirebaseToken , async(req, res)=>{
            console.log('here it is',req.headers.authorization.split(' ')[1]);
            const email =req.query.email;
            const query = {}
            if(email){
                query.buyer_email=email

                if(email !== req.token_email){
                    // return res.status(403).send({message :'22222 22 22 2 2 2 2 2forbidden access'})
                    return res.status(403).send({message :'forbidden access'})
                }
            }

            const cursor = bidasCollection.find(query)
            const result = await cursor.toArray()
            res.send(result)
        })



        app.get('/products/bids/:productsId', async (req, res) =>{
            const productId = req.params.productsId;
            const query ={product: productId}
            const cursor = bidasCollection.find(query).sort({bid_price: -1})
            const result = await cursor.toArray()
            res.send(result)
        })

        // app.get('/bid', async(req,res)=>{
        //     const query = {}
        //     if(query.email){
        //         query.buyer_eamil = email;
        //     }
        //     const cursor =bidasCollection.find(query)
        //     const result = await cursor.toArray()
        //     res.send(result)
        // })  

        app.post('/bids', async(req,res)=>{
            const newBid = req.body;
            const result = await bidasCollection.insertOne(newBid)
            res.send(result)
        })

        app.delete('/bids/:id', async(req,res)=>{
            const id = req.params.id;
            const query = {_id : new ObjectId(id)}
            const result = await bidasCollection.deleteOne(query)
            res.send(result);
        })



        console.log("Pinged your deployment. You successfully connected to MongoDB!");

    }
    finally{
            // await client.close();
    }
}

run().catch(console.dir);

module.exports = app;


// app.listen(port, ()=>{
//     console.log(`smart deals server is running on ${port}`);
// })


// client.connect()
// .then(() =>{
//     app.listen(port, ()=>{
//         console.log('port is now running on' ,port);  
//     })
// })
