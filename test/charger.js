/* Charge les règles du jeu dans Node, sans navigateur. */
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = (suite) => vm.runInThisContext(['data', 'core'].map((f) => fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8')).join('\n') + '\n' + suite);
