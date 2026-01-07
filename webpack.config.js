const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
  entry: {
    'config': './src/config.ts',
    'content': './src/content.ts',
    'page/options/options': './src/page/options/options.tsx',
    'page/popup/popup': './src/page/popup/popup.tsx',
    'page/domain-manager/domain-manager': './src/page/domain-manager/domain-manager.tsx',
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].js',
    clean: true,
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.jsx'],
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader'],
      },
    ],
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './src/page/options/options.html',
      filename: 'page/options/options.html',
      chunks: ['page/options/options'],
      inject: 'body',
    }),
    new HtmlWebpackPlugin({
      template: './src/page/popup/popup.html',
      filename: 'page/popup/popup.html',
      chunks: ['page/popup/popup'],
      inject: 'body',
    }),
    new HtmlWebpackPlugin({
      template: './src/page/domain-manager/domain-manager.html',
      filename: 'page/domain-manager/domain-manager.html',
      chunks: ['page/domain-manager/domain-manager'],
      inject: 'body',
    }),
    // 复制文件插件
    {
      apply: (compiler) => {
        compiler.hooks.afterEmit.tap('CopyFilesPlugin', () => {
          const fs = require('fs');
          const copyRecursiveSync = (src, dest) => {
            const exists = fs.existsSync(src);
            const stats = exists && fs.statSync(src);
            const isDirectory = exists && stats.isDirectory();
            if (isDirectory) {
              if (!fs.existsSync(dest)) {
                fs.mkdirSync(dest, { recursive: true });
              }
              fs.readdirSync(src).forEach(childItem => {
                copyRecursiveSync(path.join(src, childItem), path.join(dest, childItem));
              });
            } else {
              fs.copyFileSync(src, dest);
            }
          };
          // 复制 style 目录
          if (fs.existsSync('./src/style')) {
            copyRecursiveSync('./src/style', './dist/style');
          }
          // 复制 icons 目录
          if (fs.existsSync('./icons')) {
            copyRecursiveSync('./icons', './dist/icons');
          }
        });
      }
    }
  ],
  optimization: {
    minimize: false,
  },
};

