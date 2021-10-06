/* eslint-disable no-unused-vars */
'use strict';

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports["default"] = void 0;

var _fs = require("fs");

var _process = require("process");

var _child_process = require("child_process");

var _path = require("path");

var _schemaUtils = require("schema-utils");

var _schema = _interopRequireDefault(require("./schema.json"));

function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { "default": obj }; }

function _classCallCheck(instance, Constructor) { if (!(instance instanceof Constructor)) { throw new TypeError("Cannot call a class as a function"); } }

function _defineProperties(target, props) { for (var i = 0; i < props.length; i++) { var descriptor = props[i]; descriptor.enumerable = descriptor.enumerable || false; descriptor.configurable = true; if ("value" in descriptor) descriptor.writable = true; Object.defineProperty(target, descriptor.key, descriptor); } }

function _createClass(Constructor, protoProps, staticProps) { if (protoProps) _defineProperties(Constructor.prototype, protoProps); if (staticProps) _defineProperties(Constructor, staticProps); return Constructor; }

function _defineProperty(obj, key, value) { if (key in obj) { Object.defineProperty(obj, key, { value: value, enumerable: true, configurable: true, writable: true }); } else { obj[key] = value; } return obj; }

/**
 * Build go libraries with different build modes supported
 * as well as build go project and serves in the webpack
 * bundle.
 */
var GoBuildWebpackPlugin = /*#__PURE__*/function () {
  function GoBuildWebpackPlugin() {
    var options = arguments.length > 0 && arguments[0] !== undefined ? arguments[0] : {};

    _classCallCheck(this, GoBuildWebpackPlugin);

    (0, _schemaUtils.validate)(_schema["default"], options, {
      name: 'Go Build Plugin',
      baseDataPath: 'options'
    });
    this.inject = options.inject;
    this.build = options.build;
  }

  _createClass(GoBuildWebpackPlugin, [{
    key: "apply",
    value:
    /**
     * Instantiates plugin as an object on their prototype. It is called
     * once by the webpack compiler while installing the plugin.
     * @param {*} compiler Webpack compiler
     */
    function apply(compiler) {
      var _this = this;

      compiler.hooks.beforeRun.tapAsync('GoBuildWebpackPlugin', function (compilation, cb) {
        if (_this.build.length === 0) {
          return cb(new Error('Build key arguments must contain at least one object element with "resourcePath", "outputPath" & "mode" keys set.'));
        }

        if (_this.inject === true) {
          _this.inject = false;

          _this.build.forEach(function (b) {
            if (!b.resourcePath || !b.outputPath || !b.mode || !b.env) {
              return cb(new Error('Build key arguments must contain "resourcePath", "outputPath" & "mode" & "env".'));
            }

            var cmd = '';

            if (b.mode === 'ignore') {
              // Do a normal build
              cmd = "go build -o ".concat(b.outputPath, " ").concat(b.resourcePath); // Can be a go file or a package

              (0, _child_process.exec)(cmd, {
                cwd: b.cwd || '',
                env: b.env
              }, function (error, stdout, stderr) {
                if (error) {
                  return cb(error, null);
                }
              });
            } else {
              var goFileRegex = /(?:_test)\.go/g;
              var pathSeparator = '';
              var extension = '';

              switch (_process.platform) {
                case 'darwin':
                  {
                    pathSeparator = '/';
                    extension = '.dylib';
                    break;
                  }

                case 'linux':
                  {
                    pathSeparator = '/';
                    extension = '.so';
                    break;
                  }

                default:
                  {
                    // win32
                    pathSeparator = '\\';
                    extension = '.dll';
                    break;
                  }
              }

              GoBuildWebpackPlugin.getFilesRecursively(b.resourcePath);
              GoBuildWebpackPlugin.files.filter(function (f) {
                return !f.match(goFileRegex);
              }).forEach(function (srcFile) {
                var destFile = srcFile.replace("".concat((0, _path.resolve)(srcFile, '..', '..')).concat(pathSeparator), '');

                if ((0, _fs.existsSync)(b.resourcePath) && (0, _fs.lstatSync)(b.resourcePath).isDirectory()) {
                  destFile = srcFile.replace("".concat(b.resourcePath).concat(pathSeparator), '');
                }

                var fileNameInCamelCase = GoBuildWebpackPlugin.toCamelCase("lib ".concat((0, _path.basename)(destFile)));
                var destLibFile = destFile.replace((0, _path.basename)(destFile), fileNameInCamelCase).replace('.Go', extension);
                var destHeaderFile = destFile.replace((0, _path.basename)(destFile), fileNameInCamelCase).replace('.Go', '.h');
                cmd = "go build -o ".concat(b.outputPath).concat(pathSeparator).concat(destLibFile, " -buildmode=").concat(b.mode, " ").concat(srcFile);
                (0, _child_process.exec)(cmd, {
                  cwd: b.cwd || ''
                }, function (error, stdout, stderr) {
                  if (error) {
                    return cb(error, null);
                  } // Filter header files in the 'dist' folder


                  if ((0, _fs.existsSync)("".concat(b.outputPath).concat(pathSeparator).concat(destHeaderFile))) {
                    (0, _fs.rmSync)("".concat(b.outputPath).concat(pathSeparator).concat(destHeaderFile), {
                      recursive: true
                    });
                  }
                });
              });
            }
          });
        }

        cb(); // Continue compilation
      });
      compiler.hooks.watchRun.tap('GoBuildWebpackPlugin', function (compilation) {
        if (_this.build.length === 0) {
          return new Error('Build key arguments must contain at least one object element with "resourcePath", "outputPath" & "mode" keys set.');
        }

        if (_this.inject === true) {
          _this.inject = false;

          _this.build.forEach(function (b) {
            if (!b.resourcePath || !b.outputPath || !b.mode || !b.env) {
              return new Error('Build key arguments must contain "resourcePath", "outputPath" & "mode" & "env".');
            }

            var cmd = '';

            if (b.mode === 'ignore') {
              // Do a normal build
              cmd = "go build -o ".concat(b.outputPath, " ").concat(b.resourcePath); // Can be a go file or a package

              (0, _child_process.exec)(cmd, {
                cwd: b.cwd || '',
                env: b.env
              }, function (error, stdout, stderr) {
                if (error) {
                  return error, null;
                }
              });
            }
          });
        }
      });
    }
  }], [{
    key: "getFilesRecursively",
    value:
    /**
     * Takes file or folder as an input path and returns all
     * file paths from a folder (if an input path is a folder).
     * Otherwise, returns a single file path.
     * @param {string} resourcePath Path of the file or folder to
     * get one or more of their files path.
     * @returns {array} Returns all file paths from a folder (if an input
     * path is a folder). Otherwise, returns a single file path.
     */
    function getFilesRecursively(resourcePath) {
      var _this2 = this;

      if ((0, _fs.existsSync)(resourcePath) && (0, _fs.lstatSync)(resourcePath).isDirectory()) {
        (0, _fs.readdirSync)(resourcePath).forEach(function (file) {
          var abs = (0, _path.join)(resourcePath, file);
          if ((0, _fs.statSync)(abs).isDirectory()) return GoBuildWebpackPlugin.getFilesRecursively(abs);
          return _this2.files.push(abs);
        });
      } else {
        return this.files.push(resourcePath);
      }
    }
    /**
     * Takes an input string and converts it into a camelCase string.
     * @param {string} text A string to convert to a camelCase string.
     * @returns {string} Returns a camelCase string.
     */

  }, {
    key: "toCamelCase",
    value: function toCamelCase(text) {
      return text.replace(/(?:^\w|[A-Z]|\b\w|\s+)/g, function (word, index) {
        return index === 0 ? word.toLowerCase() : word.toUpperCase();
      }).replace(/\s+/g, '');
    }
  }]);

  return GoBuildWebpackPlugin;
}();

_defineProperty(GoBuildWebpackPlugin, "files", []);

var _default = GoBuildWebpackPlugin;
exports["default"] = _default;