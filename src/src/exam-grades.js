'use strict';
// Nikken Japanese word-processing speed criteria. Checked 2026-11-14.
// Original practice texts and automatic comparison provide reference scores only.
const ExamGrades = Object.freeze([
 {name:'4級',minimum:200,penalty:1,word:'ビジネス文書'},
 {name:'3級',minimum:300,penalty:1,word:'表を含むビジネス文書'},
 {name:'準2級',minimum:400,penalty:3,word:'表を含むビジネス文書'},
 {name:'2級',minimum:500,penalty:3,word:'表を含むビジネス文書'},
 {name:'準1級',minimum:600,penalty:5,word:'表・地図を含むビジネス文書'},
 {name:'1級',minimum:700,penalty:5,word:'表・地図を含むビジネス文書'},
 {name:'初段',minimum:800,penalty:5,word:'文書作成Ⅰ（表・地図）＋文書作成Ⅱ（文字処理・グラフ・計算など）'}
].map(Object.freeze));
if(typeof module!=='undefined')module.exports=ExamGrades;
