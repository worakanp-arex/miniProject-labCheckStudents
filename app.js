var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
const mongoose = require('mongoose');
const session = require('express-session');

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');
var checkRouter = require('./routes/check');
var activityRouter = require('./routes/activity');
var login_TARouter = require('./routes/login_TA');
var taRouter = require('./routes/ta');
var labRouter = require('./routes/lab');


var app = express();

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
  secret: 'your-secret-key',  
  resave: false,
  saveUninitialized: false, 
  cookie: { secure: false }    
}));

app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/check', checkRouter);
app.use('/activity', activityRouter);
app.use('/login_TA', login_TARouter);
app.use('/ta', taRouter);
app.use('/lab', labRouter);

app.use(function(req, res, next) {
  next(createError(404));
});

app.use(function(err, req, res, next) {
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  res.status(err.status || 500);
  res.render('error');
});

mongoose.connect("mongodb://127.0.0.1:27017/projectdataser", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log("MongoDB Connected"))
.catch(err => console.error(err));

module.exports = app;
