class Splash {

 constructor() {
   
  this.splashBorder = 100;
  fill(255);
  stroke(255, 0, 0)
  rect(this.splashBorder, this.splashBorder, windowWidth-this.splashBorder*2, windowHeight-this.splashBorder*2);
  // draw a rectangle like this in a 3D enviornment
  // rect(this.splashBorder-(windowWidth/2), this.splashBorder-(windowHeight/2), windowWidth-this.splashBorder*2, windowHeight-this.splashBorder*2);
  fill(0, 0, 222);
  strokeWeight(3)
   
  line(windowWidth-this.splashBorder-40, this.splashBorder+20,windowWidth-this.splashBorder-20, this.splashBorder+40)
   line(windowWidth-this.splashBorder-20, this.splashBorder+20,windowWidth-this.splashBorder-40, this.splashBorder+40)
   
  this.title = createDiv("Chase and Revenge");
  this.title.style('color:deeppink');
  this.title.style('font-family: Arial, Helvetica, sans-serif');
  this.title.position(this.splashBorder+20, this.splashBorder+20);
  
  this.name = createDiv("Bolai Fang");
  this.name.position(this.splashBorder+20, this.splashBorder+60);
  
  this.info = createDiv("My final project is a two-player interactive game called Cat vs. Mouse Battle, made with p5.js and p5.sound. One player controls the cat using the arrow keys and Shift for a special ability, while the other controls the mouse using WASD and the space bar. The game includes a start screen, character selection, map selection, timed rounds, and different sound effects and background music that respond to gameplay. In round one, the cat tries to catch the mouse, and in round two, the mouse gets a chance to fight back. This project focuses on sound as an important part of the experience by using music and audio cues to create mood and give feedback during the game. It also includes strong visual and interactive elements through animated characters, user-controlled actions, and multiple game states. Compared to my midterm, this project is more complex and shows a broader use of coding, sound, and interface design. <a href=https://editor.p5js.org/fang0364978/sketches/wReIDPCLN>view code</a>");
  
  this.info.position(this.splashBorder+20, this.splashBorder+100);
  this.info.size(windowWidth-this.splashBorder*2-50, windowHeight-this.splashBorder*2-50)
   

  
}
  
  update(){
       if(mouseX > windowWidth-this.splashBorder-40 && 
          mouseX < windowWidth-this.splashBorder-20 
          && mouseY < this.splashBorder+40 
          && mouseY > this.splashBorder+20
     ){
     return true
   }
  }
 
  hide(){
    this.title.remove()
    this.name.remove()
    this.info.remove()
  }
}

