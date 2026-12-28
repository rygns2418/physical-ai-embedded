#!/usr/bin/env bash
# platform 폴더를 기준으로 별도 터미널마다 한 역할씩 실행한다.
set -e
cd "$(dirname "$0")/.."
if [[ ! -r /opt/ros/jazzy/setup.bash ]]; then
    echo 'ROS 2 Jazzy가 필요합니다. 표준 Python 실습은 python3 -m policy.train으로 실행하세요.' >&2
    exit 1
fi
source /opt/ros/jazzy/setup.bash
export ROS_DOMAIN_ID="${BOOK_DOMAIN:-73}"
export ROS_AUTOMATIC_DISCOVERY_RANGE=LOCALHOST
unset ROS_STATIC_PEERS
mode="${1:-help}"
if [ "$#" -gt 0 ]; then shift; fi
case "$mode" in
    bridge|policy)
        exec python3 -m policy.ros "$mode" "$@"
        ;;
    record)
        exec ros2 bag record --storage mcap -o "${1:-joint_run}" --topics \
            /joint_states /joint_commands /lab/status /lab/goal_mrad
        ;;
    info)
        exec ros2 bag info "${1:-joint_run}"
        ;;
    replay)
        # 기록을 별도 이름으로 내보내 현재 명령 토픽에 섞이지 않게 한다.
        exec ros2 bag play "${1:-joint_run}" --rate 0.5 --delay 2 --remap \
            /joint_states:=/review/states /joint_commands:=/review/commands \
            /lab/status:=/review/status /lab/goal_mrad:=/review/goal_mrad
        ;;
    topic)
        exec ros2 topic "$@"
        ;;
    *)
        echo 'bash policy/ros.sh bridge|policy|topic|record|info|replay [options]' >&2
        exit 2
        ;;
esac
