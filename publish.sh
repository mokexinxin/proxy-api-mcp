#!/bin/bash

###############################################################################
# NPM 发布脚本
# 用于自动化发布 definesys-mcp 包到 npm 平台
###############################################################################

set -e  # 遇到错误立即退出

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 打印带颜色的消息
print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查是否已登录 npm
check_npm_login() {
    print_info "检查 npm 登录状态..."
    if npm whoami &>/dev/null; then
        local npm_user=$(npm whoami)
        print_success "已登录 npm,用户: $npm_user"
        return 0
    else
        print_error "未登录 npm,请先运行: npm login"
        return 1
    fi
}

# 检查 Git 工作区状态
check_git_status() {
    print_info "检查 Git 工作区状态..."
    if [[ -n $(git status -s) ]]; then
        print_warning "检测到未提交的更改:"
        git status -s
        read -p "是否继续发布? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            print_error "发布已取消"
            exit 1
        fi
    else
        print_success "工作区干净"
    fi
}

# 运行测试
run_tests() {
    print_info "运行代码检查..."
    if npm run lint; then
        print_success "代码检查通过"
    else
        print_error "代码检查失败"
        exit 1
    fi
    
    # 如果有测试,可以取消注释下面的代码
    # print_info "运行测试..."
    # if npm test; then
    #     print_success "测试通过"
    # else
    #     print_error "测试失败"
    #     exit 1
    # fi
}

# 构建项目
build_project() {
    print_info "清理旧的构建文件..."
    npm run clean
    
    print_info "构建项目..."
    if npm run build && npm run copy:json; then
        print_success "构建成功"
    else
        print_error "构建失败"
        exit 1
    fi
}

# 预览将要发布的文件
preview_package() {
    print_info "预览将要发布的文件:"
    echo "----------------------------------------"
    npm pack --dry-run 2>&1 | grep -v "npm notice"
    echo "----------------------------------------"
    
    read -p "确认发布这些文件? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_error "发布已取消"
        exit 1
    fi
}

# 更新版本号
update_version() {
    local version_type=$1
    
    print_info "当前版本: $(node -p "require('./package.json').version")"
    
    if [ -z "$version_type" ]; then
        print_info "请选择版本更新类型:"
        echo "  1) patch  - 修复 bug (1.0.0 -> 1.0.1)"
        echo "  2) minor  - 新功能 (1.0.0 -> 1.1.0)"
        echo "  3) major  - 破坏性更新 (1.0.0 -> 2.0.0)"
        echo "  4) 手动输入版本号"
        echo "  5) 不更新版本"
        read -p "请选择 (1-5): " choice
        
        case $choice in
            1) version_type="patch" ;;
            2) version_type="minor" ;;
            3) version_type="major" ;;
            4)
                read -p "请输入新版本号: " new_version
                npm version $new_version --no-git-tag-version
                print_success "版本已更新为: $new_version"
                return
                ;;
            5)
                print_info "跳过版本更新"
                return
                ;;
            *)
                print_error "无效选择"
                exit 1
                ;;
        esac
    fi
    
    print_info "更新版本类型: $version_type"
    npm version $version_type --no-git-tag-version
    
    local new_version=$(node -p "require('./package.json').version")
    print_success "版本已更新为: $new_version"
}

# 发布到 npm
publish_to_npm() {
    local npm_tag=$1
    
    if [ -z "$npm_tag" ]; then
        npm_tag="latest"
    fi
    
    print_info "发布到 npm (tag: $npm_tag)..."
    
    # 执行发布
    if npm publish --access public --tag $npm_tag; then
        local version=$(node -p "require('./package.json').version")
        print_success "成功发布版本 $version 到 npm!"
        print_info "用户可以通过以下方式使用:"
        echo ""
        echo "  # 直接运行"
        echo "  npx definesys-mcp"
        echo ""
        echo "  # 或者安装后使用"
        echo "  npm install -g definesys-mcp"
        echo "  definesys-mcp"
        echo ""
    else
        print_error "发布失败"
        exit 1
    fi
}

# 创建 Git 标签
create_git_tag() {
    local version=$(node -p "require('./package.json').version")
    local tag_name="v$version"
    
    read -p "是否创建 Git 标签 $tag_name? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        git add package.json package-lock.json
        git commit -m "chore: release $version" || true
        git tag -a $tag_name -m "Release $version"
        print_success "已创建标签: $tag_name"
        
        read -p "是否推送到远程仓库? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            git push origin main
            git push origin $tag_name
            print_success "已推送到远程仓库"
        fi
    fi
}

# 主函数
main() {
    echo ""
    echo "=========================================="
    echo "  Definesys MCP - NPM 发布脚本"
    echo "=========================================="
    echo ""
    
    # 解析命令行参数
    local version_type=""
    local npm_tag="latest"
    local skip_tests=false
    
    while [[ $# -gt 0 ]]; do
        case $1 in
            --version)
                version_type="$2"
                shift 2
                ;;
            --tag)
                npm_tag="$2"
                shift 2
                ;;
            --skip-tests)
                skip_tests=true
                shift
                ;;
            --help)
                echo "用法: ./publish.sh [选项]"
                echo ""
                echo "选项:"
                echo "  --version TYPE    版本更新类型 (patch|minor|major)"
                echo "  --tag TAG         npm 标签 (默认: latest)"
                echo "  --skip-tests      跳过测试"
                echo "  --help            显示帮助"
                echo ""
                echo "示例:"
                echo "  ./publish.sh                    # 交互式发布"
                echo "  ./publish.sh --version patch    # 自动发布 patch 版本"
                echo "  ./publish.sh --tag beta         # 发布到 beta 标签"
                exit 0
                ;;
            *)
                print_error "未知选项: $1"
                echo "使用 --help 查看帮助"
                exit 1
                ;;
        esac
    done
    
    # 执行发布流程
    check_npm_login || exit 1
    check_git_status
    
    if [ "$skip_tests" = false ]; then
        run_tests
    fi
    
    build_project
    preview_package
    update_version "$version_type"
    publish_to_npm "$npm_tag"
    create_git_tag
    
    echo ""
    print_success "🎉 发布流程完成!"
    echo ""
}

# 运行主函数
main "$@"
