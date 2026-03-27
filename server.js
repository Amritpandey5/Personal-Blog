const express = require('express');
const fs = require('fs');
const path = require('path')

const session = require('express-session');
const { json } = require('body-parser');


const app = express();
const PORT = 3000;


app.set('view engine','ejs');

app.set('views',__dirname + '/views');
app.use(express.urlencoded({ extended: true })); // parse HTML form submissions
app.use(express.json());

app.use(express.static(__dirname + '/public'));

app.use(session({
    secret:'mysecret@123',
    resave:false,
    saveUninitialized:true
}))

function checkAdmin(req,res,next){
    if(req.session && req.session.isAdmin){
        next();
    }
    else{
        res.redirect('/admin/login')
    }
}

const ARTICLES_DIR  = path.join(__dirname,'articles');



// Home Page
app.get('/',(req,res)=>{
    const files = fs.readdirSync(ARTICLES_DIR);
    const articles = files.map((file) =>{
        const data = JSON.parse(fs.readFileSync(path.join(ARTICLES_DIR,file)));
        return {
            filename:file,
            title:data.title,
            date:data.date
        }
    }) ;
    res.render('guest/home',{articles})
})

// Articles Page
app.get('/article/:filename',(req,res)=>{
    const filePath = path.join(ARTICLES_DIR,req.params.filename);
    if(fs.existsSync(filePath)){
        const article = JSON.parse(fs.readFileSync(filePath));
        res.render('guest/article',{article});
    }else{
        res.status(404).send('Article Not Found!')
    }
});


app.get('/admin/login',(req,res)=>{
    res.render('admin/login')
});

app.post('/admin/login',(req,res)=>{
    const {username,password} = req.body;
    console.log(req.body);
    
    if(username === 'admin' && password === 'admin@123'){
        req.session.isAdmin= true;
        res.redirect('/admin/dashboard')
    }else{
        res.send('Invalid Credentials')
    }
});

app.get('/admin/logout',(req,res)=>{
    res.session.destroy();
    res.redirect('/admin/login');
});

app.get('/admin/dashboard', checkAdmin, (req, res) => {
    const articlesDir = path.join(__dirname, 'articles');
    const files = fs.readdirSync(articlesDir);
    const articles = files.map(file => {
        const data = JSON.parse(fs.readFileSync(path.join(articlesDir, file)));
        return { ...data, filename: file };
    });
    res.render('admin/dashboard', { articles });
});

app.get('/admin/add',checkAdmin,(req,res)=>{
    res.render('admin/add');
});

app.post('/admin/add',checkAdmin,(req,res)=>{
    const {title,content,date} = req.body;
    const filename = title.replace(/\s+/g, '_') + '.json';
    fs.writeFileSync(
        path.join(__dirname,'articles',filename),
        JSON.stringify({title,content,date})
    );
    res.redirect('/admin/dashboard')
});

app.get('/admin/edit/:filename',checkAdmin,(req,res)=>{
    const article = JSON.parse(fs.readFileSync(path.join(__dirname,'articles',req.params.filename)));
    article.filename = req.params.filename;
    res.render('admin/edit',{article});
});

app.post('/admin/edit/:filename',checkAdmin,(req,res)=>{
    const {title,content,data} = req.body;
    const filename = req.params.filename;
    fs.writeFileSync(
        path.join(__dirname,'articles',filename),JSON.stringify({title,content,data})
    )
    res.redirect('/admin/dashboard');
});

app.get('/admin/delete/:filename', checkAdmin, (req, res) => {
    fs.unlinkSync(path.join(__dirname, 'articles', req.params.filename));
    res.redirect('/admin/dashboard');
});



app.listen(PORT,()=>{
    console.log(`Server is running at ${PORT}...`)
})