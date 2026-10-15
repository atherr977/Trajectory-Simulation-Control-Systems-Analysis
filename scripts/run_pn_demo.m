Ns=[2 3 4 5]; miss=zeros(size(Ns));
for i=1:numel(Ns)
    out=pn_guidance_demo(Ns(i),false);
    miss(i)=out.missDistance;
end
disp(table(Ns(:),miss(:),'VariableNames',{'NavigationConstant_N','FinalSeparation_m'}));
figure('Name','PN navigation constant comparison');
plot(Ns,miss,'o-','LineWidth',1.4); grid on;
xlabel('Navigation constant N'); ylabel('Final separation (m)');
title('Simplified PN kinematics: parameter comparison');
pn_guidance_demo(3,true);
