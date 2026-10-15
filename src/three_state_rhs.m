function dx = three_state_rhs(~, x, p)
%THREE_STATE_RHS Illustrative 3-state toy model [x; z; pitchLike].
% This is NOT a validated 3-DOF rigid-body flight dynamics model.
% Pitch-like state is included only to demonstrate coupled state equations.
posX = x(1); posZ = x(2); pitch = x(3);
speed = p.speed;
dx = [speed*cos(pitch); speed*sin(pitch); -p.pitchDamping*pitch];
if posZ < 0 && dx(2) < 0, dx(2) = 0; end
end
